export async function readDocument(file:File){
  if(!file.size || file.size>3*1024*1024)throw Error('Choose a document up to 3 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  let text='';
  if(/\.txt$/i.test(file.name)){
    text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  } else if(/\.docx$/i.test(file.name)){
    const {unzipSync}=await import('fflate');
    const part='word/document.xml';
    const xml=unzipSync(bytes,{filter:e=>e.name===part && e.originalSize<=3000000})[part];
    if(!xml || xml.length>3000000)throw Error('Choose a smaller Word document.');
    const source=new TextDecoder().decode(xml);
    if(/<!DOCTYPE/i.test(source))throw Error('Unsupported Word file.');
    const doc=new DOMParser().parseFromString(source,'application/xml');
    if(doc.querySelector('parsererror'))throw Error('Invalid Word file.');
    text=Array.from(doc.getElementsByTagNameNS('*','p'),p=>
      Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')
    ).join('\n');
  } else if(/\.pdf$/i.test(file.name)){
    const {getDocumentProxy,extractText}=await import('unpdf');
    const pdf=await getDocumentProxy(bytes);
    try{
      if(pdf.numPages>10)throw Error('Choose up to 10 pages.');
      text=(await extractText(pdf,{mergePages:true})).text;
    }finally{await pdf.loadingTask.destroy()}
  } else throw Error('Choose PDF, DOCX or TXT.');
  text=text.trim();
  if(!text || text.includes('\0'))throw Error('No readable text. Paste the text instead.');
  return text;
}
