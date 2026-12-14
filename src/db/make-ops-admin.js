const bcrypt = require('bcryptjs');
const db = require('./index');

db.prepare(`INSERT INTO users (name, email, password_hash, phone, role, created_at)
            VALUES (?, ?, ?, ?, 'admin', ?)`)
  .run('Ops Admin', 'ops.admin@foyer.test', bcrypt.hashSync('ChangeMe123', 10), '', Date.now());
console.log('Ops admin created. Password: ChangeMe123');
