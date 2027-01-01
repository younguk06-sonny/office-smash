import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['main.js'],bundle:true,minify:true,format:'iife',write:false,loader:{'.webp':'dataurl','.json':'json'},target:'es2020',legalComments:'none',charset:'utf8'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');fs.writeFileSync('build/index.html',fs.readFileSync('index.src.html','utf8').replace('/*FONT*/',()=>fs.existsSync('fonts.css')?fs.readFileSync('fonts.css','utf8'):'').replace('/*APP*/',()=>js));console.log((fs.statSync('build/index.html').size/1e6).toFixed(2)+'MB');
