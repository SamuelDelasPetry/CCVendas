const sqlite3 = require('sqlite3');
const path = require('node:path');
const db = new sqlite3.Database(process.env.DB_FILE || path.resolve(__dirname, '../../database.sqlite'));
const ready = new Promise((resolve, reject) => {
    db.run(`CREATE TABLE IF NOT EXISTS itens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        descricao TEXT NOT NULL DEFAULT '',
        imagem TEXT NOT NULL DEFAULT '',
        quantidade INTEGER NOT NULL CHECK (quantidade >= 0)
    )`, error => {
        if (error) return reject(error);
        db.all('PRAGMA table_info(itens)', (error, columns) => {
            if (error) return reject(error);
            if (columns.some(column => column.name === 'imagem')) return resolve();
            db.run("ALTER TABLE itens ADD COLUMN imagem TEXT NOT NULL DEFAULT ''", error => error ? reject(error) : resolve());
        });
    });
});
module.exports = { db, ready };
