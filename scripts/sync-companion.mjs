import {copyFile} from 'node:fs/promises';
for(const app of ['marketing','portal'])for(const file of ['CompanionGuide.tsx','companion.css'])await copyFile(new URL('../shared/companion/'+file,import.meta.url),new URL('../apps/'+app+'/src/'+file,import.meta.url));
