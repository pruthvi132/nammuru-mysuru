// A stand-in for the artifact runtime's window.claude (user · db · room), for local checks only.
// Pages in one browser context share the db (localStorage + BroadcastChannel) and the room (BroadcastChannel).
// ?as=<id> picks who you are; ids starting "visitor" can't write; ?claude=off means no runtime at all.
;(() => {
  const q = new URLSearchParams(location.search)
  if (q.get('claude') === 'off') return
  const uid = q.get('as') || 'u-me'
  const canWrite = !uid.startsWith('visitor')
  const bc = new BroadcastChannel('mock-claude')
  const KEY = 'mockdb'
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{}')
    } catch {
      return {}
    }
  }
  let store = load()
  const subs = new Set()
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(store))
    // send the whole store: another page's localStorage can lag behind this message
    bc.postMessage({ t: 'db', store })
    fire()
  }
  const fire = () => queueMicrotask(() => subs.forEach((f) => f()))
  bc.addEventListener('message', (e) => {
    if (e.data.t === 'db') {
      store = e.data.store ?? load()
      fire()
    }
  })
  const parentOf = (p) => p.split('/').slice(0, -1).join('/')
  const docSnap = (path) => ({ id: path.split('/').pop(), exists: path in store, data: () => (path in store ? structuredClone(store[path]) : undefined), metadata: { fromCache: false } })
  const deny = () => {
    const e = new Error('not permitted')
    e.code = 'permission_denied'
    return Promise.reject(e)
  }
  const doc = (path) => ({
    id: path.split('/').pop(),
    path,
    get: async () => docSnap(path),
    set: (v) => (canWrite ? ((store[path] = structuredClone(v)), save(), Promise.resolve()) : deny()),
    update: (v) => (canWrite ? ((store[path] = { ...(store[path] || {}), ...v }), save(), Promise.resolve()) : deny()),
    delete: () => (canWrite ? (delete store[path], save(), Promise.resolve()) : deny()),
    onSnapshot: (fn) => {
      const f = () => fn(docSnap(path))
      subs.add(f)
      f()
      return () => subs.delete(f)
    },
    collection: (name) => collection(`${path}/${name}`),
  })
  const query = (path, filters = [], order = null, lim = null) => {
    const run = () => {
      let ids = Object.keys(store).filter((k) => parentOf(k) === path)
      for (const [f, op, v] of filters) {
        ids = ids.filter((k) => {
          const x = store[k][f]
          if (op === 'array-contains') return Array.isArray(x) && x.includes(v)
          if (op === '==') return x === v
          return true
        })
      }
      if (order) ids.sort((a, b) => ((store[a][order[0]] ?? 0) - (store[b][order[0]] ?? 0)) * (order[1] === 'desc' ? -1 : 1))
      if (lim) ids = ids.slice(0, lim)
      return { docs: ids.map(docSnap), size: ids.length, empty: !ids.length, metadata: { fromCache: false } }
    }
    return {
      where: (f, op, v) => query(path, [...filters, [f, op, v]], order, lim),
      orderBy: (f, dir = 'asc') => query(path, filters, [f, dir], lim),
      limit: (n) => query(path, filters, order, n),
      get: async () => run(),
      onSnapshot: (fn) => {
        const f = () => fn(run())
        subs.add(f)
        f()
        return () => subs.delete(f)
      },
    }
  }
  const collection = (path) => ({
    ...query(path),
    doc: (id) => doc(`${path}/${id}`),
    add: (v) => {
      if (!canWrite) return deny()
      const id = Math.random().toString(36).slice(2, 12)
      store[`${path}/${id}`] = structuredClone(v)
      save()
      return Promise.resolve(doc(`${path}/${id}`))
    },
  })
  const db = { doc, collection }

  const user = {
    id: async () => uid,
    can: async () => canWrite,
    canEdit: async () => false,
    isOwner: async () => false,
    me: async () => ({ id: uid, name: uid, color: '#ffb020' }),
    profiles: async (ids) => ids.map((id) => ({ id, name: id })),
  }

  // room: presence over BroadcastChannel
  const peer = Math.random().toString(36).slice(2, 10)
  const rc = new BroadcastChannel('mock-room')
  let mine = {}
  const others = new Map()
  const listeners = new Set()
  const snapshot = () => [
    { peer, by: uid, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine, updatedAt: Date.now() },
    ...[...others.values()].map((o) => ({ ...o, isMe: false, sameTab: false })),
  ]
  const tell = (joined = [], updated = [], left = []) => {
    const peers = snapshot()
    listeners.forEach((f) => f({ peers, joined, updated, left }))
  }
  rc.addEventListener('message', (e) => {
    const m = e.data
    if (m.t === 'p') {
      const had = others.has(m.peer)
      const o = { peer: m.peer, by: m.by, kind: 'viewer', guest: false, presence: m.presence, updatedAt: Date.now() }
      others.set(m.peer, o)
      tell(had ? [] : [o], had ? [o] : [])
    }
    if (m.t === 'hello') rc.postMessage({ t: 'p', peer, by: uid, presence: mine })
    if (m.t === 'bye') {
      const o = others.get(m.peer)
      others.delete(m.peer)
      if (o) tell([], [], [o])
    }
  })
  addEventListener('pagehide', () => rc.postMessage({ t: 'bye', peer }))
  rc.postMessage({ t: 'hello' })
  const room = {
    presence: async (patch) => {
      for (const [k, v] of Object.entries(patch)) v === null ? delete mine[k] : (mine[k] = v)
      mine = { ...mine }
      rc.postMessage({ t: 'p', peer, by: uid, presence: mine })
    },
    peers: snapshot,
    onPeers: (fn) => {
      listeners.add(fn)
      queueMicrotask(() => fn({ peers: snapshot(), joined: snapshot(), updated: [], left: [] }))
      return () => listeners.delete(fn)
    },
    emit: async () => {},
    on: () => () => {},
    connected: () => true,
    onConnection: (fn) => (queueMicrotask(() => fn(true)), () => {}),
  }

  const caps = { user, db, room }
  window.claude = { use: (name) => new Promise((r) => setTimeout(() => r(caps[name] ?? null), 150)) }
  window.__mockdb = { get: () => store, reset: () => ((store = {}), save()) }
})()
