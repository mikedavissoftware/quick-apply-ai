
import fs from 'fs';

const content = fs.readFileSync('src/components/DocumentStudio.tsx', 'utf-8');
const openDivs = (content.match(/<div/g) || []).length;
const closeDivs = (content.match(/<\/div>/g) || []).length;

console.log(`Open: ${openDivs}, Close: ${closeDivs}`);
