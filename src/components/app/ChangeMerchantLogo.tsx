import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MerchantLogo } from "@/components/app/MerchantLogo";
import { shrinkLogo } from "@/components/app/merchantImage";
import { Button } from "@/components/ui/button";
import type { Merchant } from "@/lib/roleta";

export function ChangeMerchantLogo({merchant,canEdit,save}:{merchant:Merchant;canEdit:boolean;save:(id:string,patch:Partial<Merchant>)=>Promise<boolean>}) {
  const input=useRef<HTMLInputElement>(null);
  const generation=useRef(0);
  const lock=useRef(false);
  const allowed=useRef(canEdit);allowed.current=canEdit;
  const [draft,setDraft]=useState<string>();
  const [busy,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>()=>{generation.current++;},[]);
  const choose=async(file:File)=>{
    if(lock.current||!allowed.current)return;
    const id=++generation.current;lock.current=true;setBusy(true);setError("");
    try{
      if(!file.type.startsWith("image/")||file.size>20_000_000)throw Error("Imagem inválida ou maior que 20 MB.");
      const next=await shrinkLogo(file);
      if(id===generation.current&&allowed.current)setDraft(next);
    }catch{if(id===generation.current)setError("Não deu para abrir essa imagem. Escolha outra.");}
    finally{lock.current=false;if(id===generation.current)setBusy(false);}
  };
  const confirm=async()=>{
    if(!draft||lock.current||!allowed.current)return;
    if(!window.confirm("Alterar a logo de "+merchant.name+" no cadastro do comércio? Ela será usada também nos outros sorteios vinculados a esse comércio."))return;
    const id=++generation.current;lock.current=true;setSaving(true);setError("");
    try{
      const ok=await save(merchant.id,{logo:draft});
      if(id!==generation.current)return;
      if(ok){setDraft(undefined);toast.success("Logo atualizada.");}
      else setError("Não foi possível salvar a logo. Tente novamente.");
    }catch{if(id===generation.current)setError("Não foi possível salvar a logo. Tente novamente.");}
    finally{lock.current=false;if(id===generation.current)setSaving(false);}
  };
  return <div className="space-y-2">
    <input ref={input} type="file" accept="image/*" className="hidden" aria-label="Nova imagem da logo" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void choose(file);}}/>
    <Button type="button" variant="soft" size="touch" className="w-full" disabled={!canEdit||busy||saving} onClick={()=>input.current?.click()}><ImagePlus/>{busy?"Abrindo imagem…":"Alterar logo"}</Button>
    {draft&&<div className="space-y-2 rounded-2xl border border-border bg-secondary/60 p-3">
      <p className="text-sm font-bold">Prévia da nova logo</p>
      <MerchantLogo logo={draft} name={merchant.name+" (nova logo)"} className="mx-auto h-24 w-24"/>
      <p className="text-sm text-muted-foreground">Salvar a logo atualiza o cadastro do comércio, inclusive outros sorteios vinculados. Não altera os participantes nem o prêmio.</p>
      <div className="flex gap-2">
        <Button type="button" variant="soft" size="touch" className="flex-1" disabled={busy||saving} onClick={()=>{setDraft(undefined);setError("");}}>Cancelar imagem</Button>
        <Button type="button" variant="gold" size="touch" className="flex-1" disabled={!canEdit||busy||saving} onClick={()=>void confirm()}>{saving?"Salvando…":"Salvar logo"}</Button>
      </div>
    </div>}
    {error&&<p role="alert" className="text-sm text-gold">{error}</p>}
  </div>;
}
