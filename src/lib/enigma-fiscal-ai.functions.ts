import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateFiscalBatch, type FiscalItem } from "./enigma-fiscal-ai";
import type { FiscalGatewayResult } from "./enigma-fiscal-gateway.server";

// A local safety limit is additional to (not a replacement for) provider-side quota.
// Production activation requires a verified workspace-level budget and an explicit account.
let lastCall=0,day="",count=0,busy=false;
export const consultFiscalAi = createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .inputValidator((raw:unknown):FiscalItem[]=>{const items=validateFiscalBatch(raw);if(!items)throw Error("Lote inválido.");return items;})
 .handler(async({data,context}):Promise<FiscalGatewayResult>=>{
  const enabled=process.env["EP_C_AI_ENABLED"]==="true";
  const budgetConfirmed=process.env["EP_C_AI_BUDGET_CONFIRMED"]==="true";
  const key=process.env["LOVABLE_API_KEY"];
  const owner=process.env["EP_C_AI_ALLOWED_USER"];
  if(!enabled||!budgetConfirmed||!key||!owner||context.userId!==owner)return {status:"disabled"};
  const access=await context.supabase.rpc("roleta_enter");
  if(access.error||!access.data||typeof access.data!=="object"||(access.data as {allowed?:boolean}).allowed!==true)return {status:"disabled"};
  const now=Date.now(),date=new Date(now).toISOString().slice(0,10);
  if(day!==date){day=date;count=0;}
  if(busy||now-lastCall<60000||count>=10)return {status:"limited"};
  busy=true;lastCall=now;count++;
  try{const {fiscalGateway}=await import("./enigma-fiscal-gateway.server");return await fiscalGateway(data,{enabled,budgetConfirmed,key});}
  catch{return {status:"unavailable"};}
  finally{busy=false;}
 });
