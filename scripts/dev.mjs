import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import handler from '../api/analyze.js';

const assets = {
  '/':['index.html','text/html'],
  '/styles.css':['styles.css','text/css'],
  '/app.js':['app.js','text/javascript'],
};
const port = Number(process.env.PORT || 3000);

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/api/analyze') {
    let length = 0;
    const chunks = [];
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 180000) {
        res.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    req.body = Buffer.concat(chunks).toString('utf8');
    return handler(req, res);
  }
  if (!Object.hasOwn(assets, path)) return res.writeHead(404).end();
  const [file, type] = assets[path];
  const bytes = await readFile(new URL('../public/' + file, import.meta.url));
  res.writeHead(200, {'Content-Type':type + '; charset=utf-8'}).end(bytes);
}).listen(port, '127.0.0.1', () => console.log('RoleFit at http://127.0.0.1:' + port));
