const fs = require('fs');
let t = fs.readFileSync('template.html', 'utf8');
const eng = fs.readFileSync('engine.js', 'utf8');
const rows = [
  ['8×8 (классика)', 60, 24, 14, 22],
  ['10×10', 60, 20, 22, 18],
  ['12×12 (Караван)', 60, 18, 25, 17],
].map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('\n          ');
const les = fs.readFileSync('lessons.js','utf8');
const dr=fs.readFileSync('drills.js','utf8'),sc=fs.readFileSync('school.js','utf8');
const stu=fs.readFileSync('studies.js','utf8');
const chs=fs.readFileSync('chars.js','utf8').replace('/*IMG_LEVI*/',()=>fs.readFileSync('av_levi.txt','utf8')).replace('/*IMG_CAT*/',()=>fs.readFileSync('av_cat.txt','utf8')).replace('/*IMG_FISCHER*/',()=>fs.readFileSync('av_fischer.txt','utf8')).replace('/*IMG_MITTENS*/',()=>fs.readFileSync('av_mittens.txt','utf8'));
const core=fs.readFileSync('core.js','utf8');
const net=fs.readFileSync('net.js','utf8');
const rep=fs.readFileSync('report.js','utf8');
t = t.replace('/*NET*/', () => net).replace('/*CORE*/', () => core).replace('/*REPORT*/', () => rep).replace('/*CHARS*/', () => chs).replace('/*STUDIES*/', () => stu).replace('/*DRILLS*/', () => dr).replace('/*SCHOOL*/', () => sc).replace('/*LESSONS*/', () => les).replace('/*SPROWS*/', rows).replace('/*ENGINE*/', () => eng);
fs.writeFileSync('index.html', t);
console.log('built', t.length, 'bytes');
