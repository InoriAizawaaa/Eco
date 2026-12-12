@echo off
chcp 65001 >nul
echo Starting EcoScan AI at http://localhost:5173 ...
start "" "http://localhost:5173"
where node >nul 2>nul
if %errorlevel%==0 (
  node -e "const h=require('http'),f=require('fs'),p=require('path'),m={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};h.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/')u='/index.html';const fp=p.join(process.cwd(),u);f.readFile(fp,(e,d)=>{if(e){r.writeHead(404);r.end('Not Found');return;}r.writeHead(200,{'Content-Type':m[p.extname(fp)]||'application/octet-stream'});r.end(d);});}).listen(5173,()=>console.log('EcoScan AI running at http://localhost:5173'));"
) else (
  python -m http.server 5173
)
