// Server-only transport. Native Lovable gateway; no dependency or database change.
import { FISCAL_INSTRUCTIONS, MAX_AI_ITEMS, validateFiscalBatch, validateFiscalSuggestions, compareFiscalSuggestions, type FiscalSuggestion } from "./enigma-fiscal-ai";

export type FiscalGatewayResult = {status:"disabled"|"unavailable"|"limited"; diagnostic?:string} | {status:"verified";suggestions:FiscalSuggestion[]};
type Config={enabled:boolean;budgetConfirmed:boolean;key:string|undefined};
class FiscalFailure extends Error { constructor(readonly code:string){super(code);} }
const url="https://ai.gateway.lovable.dev/v1/responses";
const schema={type:"object",properties:{suggestions:{type:"array",maxItems:MAX_AI_ITEMS,items:{type:"object",properties:{id:{type:"string"},kind:{type:"string",enum:["answer","not_answer","uncertain"]},quote:{type:"string"},answer:{type:["string","null"]}},required:["id","kind","quote","answer"],additionalProperties:false}}},required:["suggestions"],additionalProperties:false};
export async function fiscalGateway(raw:unknown,config:Config,transport:typeof fetch=fetch):Promise<FiscalGatewayResult>{
 if(!config.enabled||!config.budgetConfirmed||!config.key)return {status:"disabled"};
 const items=validateFiscalBatch(raw);if(!items)return {status:"unavailable"};
 const one=async(independent:boolean)=>{
  const res=await transport(url,{method:"POST",headers:{Authorization:"Bearer "+config.key,"Content-Type":"application/json"},redirect:"error",signal:AbortSignal.timeout(20000),body:JSON.stringify({model:"openai/gpt-6-astra",instructions:FISCAL_INSTRUCTIONS+(independent?" Faça uma conferência independente, sem presumir qualquer conclusão anterior.":""),input:JSON.stringify(items),reasoning:{effort:"low"},max_output_tokens:2500,store:false,text:{format:{type:"json_schema",name:"ep_c_fiscal",strict:true,schema}}})});
  if(!res.ok)throw new FiscalFailure("GW-"+res.status);
  const rawText=await res.text();if(rawText.length>100000)throw new FiscalFailure("GW-SIZE");
  const body=JSON.parse(rawText) as {status?:string;output?:{type?:string;content?:{type?:string;text?:string}[]}[]};
  if(body.status!=="completed"||!Array.isArray(body.output))throw new FiscalFailure("GW-INCOMPLETE");
  const parts=body.output.filter(x=>x.type==="message").flatMap(x=>x.content??[]).filter(x=>x.type==="output_text");
  if(parts.length!==1||typeof parts[0]?.text!=="string"||parts[0].text.length>18000)throw new FiscalFailure("GW-OUTPUT");
  const value=JSON.parse(parts[0].text) as {suggestions?:unknown};
  const checked=validateFiscalSuggestions(items,value.suggestions);
  if(!checked)throw new FiscalFailure("GW-SCHEMA");return checked;
 };
 try{
  const first=await one(false);
  if(first.every(x=>x.kind==="uncertain"))return {status:"verified",suggestions:first};
  const second=await one(true);
  const suggestions=compareFiscalSuggestions(items,first,second);
  return suggestions?{status:"verified",suggestions}:{status:"unavailable"};
 }catch(err){return {status:"unavailable",diagnostic:err instanceof FiscalFailure?err.code:err instanceof Error&&["AbortError","TimeoutError"].includes(err.name)?"GW-TIMEOUT":err instanceof SyntaxError?"GW-JSON":"GW-TRANSPORT"};}
}
