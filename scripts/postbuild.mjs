import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const html=await readFile('dist/index.html','utf8');
for(const [path,title] of [['play','Play'],['coach','Meet the Coach'],['facility','Facility'],['about','About Us'],['contact','Contact Us'],['code-of-conduct','Code of Conduct'],['waiver','Participant Waiver'],['thank-you','Thank you']]){
 await mkdir(`dist/${path}`,{recursive:true});
 await writeFile(`dist/${path}/index.html`,html.replace(/<title>.*?<\/title>/s,`<title>${title} | Pondview Pickleball</title>`));
}

// A new filename prevents cached confirmation text surviving a script edit.
const script = await readFile('waiver/sign.js');
const version = createHash('sha256').update(script).digest('hex').slice(0, 12);
const filename = `sign-${version}.js`;
const waiver = await readFile('waiver/index.html', 'utf8');
const source = 'src="/waiver/sign.js"';
if (!waiver.includes(source)) throw new Error('Missing signing script in waiver/index.html');
await writeFile(`dist/waiver/${filename}`, script);
await writeFile('dist/waiver/sign.js', script); // Also support the previous URL.
await writeFile('dist/waiver/index.html', waiver.replace(source, `src="/waiver/${filename}"`));
await mkdir('dist/assets',{recursive:true});
await writeFile('dist/assets/waiver.css',await readFile('waiver/waiver.css'));
