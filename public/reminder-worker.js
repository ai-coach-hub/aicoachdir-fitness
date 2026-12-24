self.addEventListener("push",event=>{
  const {title,body,path,coach}=event.data.json();
  event.waitUntil(self.registration.showNotification(coach==="weekly"?title:title+" Coach",{
    body,icon:"/coach-192.png",tag:"coach-"+coach,data:{path}
  }));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const url=new URL(event.notification.data.path,self.location.origin);
  if(url.origin===self.location.origin)event.waitUntil(self.clients.openWindow(url.href));
});
