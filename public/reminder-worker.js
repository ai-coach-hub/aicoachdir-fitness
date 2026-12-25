self.addEventListener("push",event=>{
  const {title,body,path,coach}=event.data.json();
  event.waitUntil(self.registration.showNotification(coach==="weekly"?title:title+" Coach",{
    body,icon:"/coach-192.png",tag:"coach-"+coach,data:{path}
  }));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const url=new URL(event.notification.data.path,self.location.origin);
  if(url.origin!==self.location.origin)return;
  // Previously delivered alerts may still point to chat.
  if(url.pathname==="/budgeting/launch" && ["?destination=coach","?destination=tracker"].includes(url.search)){
    url.search="?destination=tracker";
    event.waitUntil(openBudget(url.href));
  }else event.waitUntil(self.clients.openWindow(url.href));
});

async function openBudget(launch){
  if(self.clients.matchAll){
    try{
      const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
      const tracker=windows.find(client=>client.url===self.location.origin+"/budget/tracker");
      if(tracker){await tracker.focus();return}
    }catch{/* Fall back to verified launch if the tracker was closed. */}
  }
  return self.clients.openWindow(launch);
}
