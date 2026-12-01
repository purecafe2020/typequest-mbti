const http=require('http'),fs=require('fs'),path=require('path');
const dir=__dirname;
const t={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.xml':'application/xml','.txt':'text/plain'};
http.createServer((q,s)=>{
  let p=decodeURIComponent(q.url.split('?')[0]);
  if(p==='/')p='/index.html';
  fs.readFile(path.join(dir,p),(e,d)=>{
    if(e){s.writeHead(404);s.end('not found');return;}
    s.writeHead(200,{'Content-Type':t[path.extname(p)]||'application/octet-stream'});
    s.end(d);
  });
}).listen(8772,'127.0.0.1',()=>console.log('up 8772'));
