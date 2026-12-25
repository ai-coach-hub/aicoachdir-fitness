import { NextResponse } from "next/server";

export function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin)
    return new NextResponse(null,{status:403});
  const response=new NextResponse(null,{status:204,headers:{"Cache-Control":"no-store"}});
  response.cookies.set("aicoachdir_budget_member","",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:0});
  return response;
}
