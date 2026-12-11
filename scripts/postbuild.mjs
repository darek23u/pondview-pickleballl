import { readFile, mkdir, writeFile } from 'node:fs/promises';
const html=await readFile('dist/index.html','utf8');
for(const [path,title] of [['play','Play'],['coach','Meet the Coach'],['facility','Facility'],['about','About Us'],['contact','Contact Us'],['code-of-conduct','Code of Conduct'],['waiver','Participant Waiver'],['thank-you','Thank you']]){
 await mkdir(`dist/${path}`,{recursive:true});
 await writeFile(`dist/${path}/index.html`,html.replace(/<title>.*?<\/title>/s,`<title>${title} | Pondview Pickleball</title>`));
}

for(const file of ['index.html','sign.js']){
 await writeFile('dist/waiver/'+file,await readFile('waiver/'+file));
}
await mkdir('dist/assets',{recursive:true});
await writeFile('dist/assets/waiver.css',await readFile('waiver/waiver.css'));
