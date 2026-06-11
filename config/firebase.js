const admin = require('firebase-admin');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config();

// ==========================================
// In-Memory Mock Firestore for Local Testing
// ==========================================
class MockDocRef {
  constructor(collectionName, id, store) {
    this.collectionName = collectionName;
    this.id = id;
    this.store = store;
  }

  async get() {
    const data = this.store[this.collectionName]?.[this.id];
    return {
      id: this.id,
      exists: !!data,
      data: () => data ? JSON.parse(JSON.stringify(data)) : undefined,
      ref: this
    };
  }

  async set(data, options = {}) {
    if (!this.store[this.collectionName]) {
      this.store[this.collectionName] = {};
    }
    const current = this.store[this.collectionName][this.id] || {};
    // Map timestamps if dates
    const parsedData = { ...data };
    for (const [key, val] of Object.entries(parsedData)) {
      if (val instanceof Date) {
        parsedData[key] = val;
      }
    }
    if (options.merge) {
      this.store[this.collectionName][this.id] = { ...current, ...parsedData };
    } else {
      this.store[this.collectionName][this.id] = parsedData;
    }
  }

  async update(data) {
    if (!this.store[this.collectionName] || !this.store[this.collectionName][this.id]) {
      throw new Error(`Document not found: ${this.id}`);
    }
    const current = this.store[this.collectionName][this.id];
    const parsedData = { ...data };
    for (const [key, val] of Object.entries(parsedData)) {
      if (val instanceof Date) {
        parsedData[key] = val;
      }
    }
    this.store[this.collectionName][this.id] = { ...current, ...parsedData };
  }

  async delete() {
    if (this.store[this.collectionName]) {
      delete this.store[this.collectionName][this.id];
    }
  }
}

class MockQuery {
  constructor(collectionName, store, filters = [], order = null) {
    this.collectionName = collectionName;
    this.store = store;
    this.filters = filters;
    this.order = order;
    this.limitVal = null;
    this.selectFields = null;
  }

  where(field, op, val) {
    return new MockQuery(
      this.collectionName,
      this.store,
      [...this.filters, { field, op, val }],
      this.order
    );
  }

  orderBy(field, dir = 'asc') {
    return new MockQuery(
      this.collectionName,
      this.store,
      this.filters,
      { field, dir }
    );
  }

  limit(num) {
    const q = new MockQuery(this.collectionName, this.store, this.filters, this.order);
    q.limitVal = num;
    return q;
  }

  select(...fields) {
    const q = new MockQuery(this.collectionName, this.store, this.filters, this.order);
    q.selectFields = fields;
    return q;
  }

  async get() {
    let docs = [];
    const colData = this.store[this.collectionName] || {};
    for (const [id, data] of Object.entries(colData)) {
      docs.push({ id, data });
    }

    // Apply filters
    for (const filter of this.filters) {
      docs = docs.filter(doc => {
        const val = doc.data[filter.field];
        if (filter.op === '==') {
          return String(val) === String(filter.val);
        }
        return true;
      });
    }

    // Apply sorting order
    if (this.order) {
      const { field, dir } = this.order;
      docs.sort((a, b) => {
        let valA = a.data[field];
        let valB = b.data[field];
        if (valA instanceof Date) valA = valA.getTime();
        if (valB instanceof Date) valB = valB.getTime();
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;
        if (valA < valB) return dir === 'asc' ? -1 : 1;
        if (valA > valB) return dir === 'asc' ? 1 : -1;
        return 0;
      });
    }

    // Apply limit
    if (this.limitVal !== null) {
      docs = docs.slice(0, this.limitVal);
    }

    const docSnapshots = docs.map(doc => ({
      id: doc.id,
      exists: true,
      data: () => doc.data,
      ref: new MockDocRef(this.collectionName, doc.id, this.store)
    }));

    return {
      empty: docSnapshots.length === 0,
      size: docSnapshots.length,
      docs: docSnapshots,
      forEach: (cb) => docSnapshots.forEach(cb),
    };
  }
}

class MockFirestore {
  constructor() {
    this.store = {};
  }

  settings() {}

  collection(name) {
    const self = this;
    return {
      doc(id) {
        const docId = id || Math.random().toString(36).substring(2, 15);
        return new MockDocRef(name, docId, self.store);
      },
      where(field, op, val) {
        return new MockQuery(name, self.store).where(field, op, val);
      },
      orderBy(field, dir) {
        return new MockQuery(name, self.store).orderBy(field, dir);
      },
      select(...fields) {
        return new MockQuery(name, self.store).select(...fields);
      },
      async get() {
        return new MockQuery(name, self.store).get();
      }
    };
  }

  batch() {
    const operations = [];
    return {
      delete(ref) {
        operations.push(() => ref.delete());
      },
      async commit() {
        for (const op of operations) {
          await op();
        }
      }
    };
  }

  async runTransaction(cb) {
    const self = this;
    const transaction = {
      async get(refOrQuery) {
        return refOrQuery.get();
      },
      set(ref, data) {
        ref.set(data);
      },
      update(ref, data) {
        ref.update(data);
      }
    };
    return cb(transaction);
  }
}

// ==========================================
// Initialization Router
// ==========================================
let db;
let isMock = false;

try {
  let credential;

  // Option 1: Load from service account path
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH && fs.existsSync(path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH))) {
    const serviceAccountPath = path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    credential = admin.credential.cert(serviceAccount);
  }
  // Option 2: Load from environment variables
  else if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
    credential = admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: privateKey,
    });
  }

  if (credential && process.env.NODE_ENV !== 'test') {
    admin.initializeApp({ credential });
    db = admin.firestore();
    db.settings({ ignoreUndefinedProperties: true });
    console.log("Firebase Admin SDK initialized successfully using certificate.");
  } else {
    // If no credentials are found or running test suite, fallback to local memory Mock
    db = new MockFirestore();
    isMock = true;
    console.log("Using Mock in-memory Firestore (test/fallback mode).");
  }
} catch (error) {
  console.warn("Firebase cert load failed. Falling back to Mock in-memory Firestore. Reason:", error.message);
  db = new MockFirestore();
  isMock = true;
}

module.exports = { admin: isMock ? null : admin, db, isMock };
