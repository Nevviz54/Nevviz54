// build.js — junta todos os arquivos de src/ num único index.html jogável.
// Uso: node build.js
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, 'src');
const tpl = fs.readFileSync(path.join(src, 'template.html'), 'utf8');
const css = fs.readFileSync(path.join(src, 'style.css'), 'utf8');
const files = fs.readdirSync(src).filter(f => /^\d\d_.*\.js$/.test(f)).sort();
const js = files.map(f => `// ===== ${f} =====\n` + fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
if (/<\/script/i.test(js)) throw new Error('O JS contém "</script" — isso quebraria o HTML.');
const out = tpl.split('/*CSS*/').join(css).split('/*JS*/').join(js);
fs.writeFileSync(path.join(__dirname, 'index.html'), out);
console.log(`index.html gerado: ${(out.length / 1024).toFixed(0)} KB, ${files.length} módulos`);
