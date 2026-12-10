import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMerchant, createSeedData } from "@/lib/roleta";
const mocks=vi.hoisted(()=>({shrink:vi.fn(),save:vi.fn(),store:vi.fn(),add:vi.fn()}));
vi.mock("@/components/app/merchantImage",()=>({shrinkLogo:mocks.shrink}));
vi.mock("@/lib/store",()=>({useStore:mocks.store}));
import { MerchantPicker } from "@/components/app/MerchantPicker";
const logo="data:image/png;base64,AAAA";
const old="data:image/png;base64,BBBB";
const a=createMerchant({name:"Comércio A",logo:old,address:"Rua A",contact:"Contato A"});
const b=createMerchant({name:"Comércio B",logo:old,address:"",contact:""});
const props={idPrefix:"draw",value:a.id,onChange:vi.fn(),resetKey:true,allowLogoChange:true};
beforeEach(()=>{
 vi.resetAllMocks();
 mocks.shrink.mockResolvedValue(logo);mocks.save.mockResolvedValue(true);
 mocks.store.mockReturnValue({data:{...createSeedData(),merchants:[a,b]},canEdit:true,updateMerchant:mocks.save,addMerchant:mocks.add});
 vi.spyOn(window,"confirm").mockReturnValue(true);
});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
async function choose(){await act(async()=>fireEvent.change(screen.getByLabelText("Nova imagem da logo"),{target:{files:[new File(["fake"],"logo.png",{type:"image/png"})]}}));}
it("shows the logo action in edit mode and saves only the selected merchant logo after preview",async()=>{
 render(<MerchantPicker {...props}/>);
 expect(screen.getByRole("button",{name:"Alterar logo"})).toBeEnabled();
 expect(screen.getByRole("button",{name:"Alterar logo"})).toHaveAttribute("type","button");
 await choose();expect(screen.getByText("Prévia da nova logo")).toBeVisible();expect(mocks.save).not.toHaveBeenCalled();
 await act(async()=>fireEvent.click(screen.getByRole("button",{name:"Salvar logo"})));
 expect(mocks.save).toHaveBeenCalledExactlyOnceWith(a.id,{logo});
 expect(mocks.add).not.toHaveBeenCalled();expect(props.onChange).not.toHaveBeenCalled();
 expect(screen.queryByText("Prévia da nova logo")).not.toBeInTheDocument();
});
it("cancelled confirmation and cancel image keep old logo",async()=>{
 render(<MerchantPicker {...props}/>);await choose();vi.mocked(window.confirm).mockReturnValue(false);
 fireEvent.click(screen.getByRole("button",{name:"Salvar logo"}));expect(mocks.save).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole("button",{name:"Cancelar imagem"}));
 expect(screen.queryByText("Prévia da nova logo")).not.toBeInTheDocument();
 expect(screen.getByAltText("Logo de Comércio A")).toHaveAttribute("src",old);
});
it("failed cloud save preserves the preview and permits retry",async()=>{
 mocks.save.mockResolvedValue(false);render(<MerchantPicker {...props}/>);await choose();
 await act(async()=>fireEvent.click(screen.getByRole("button",{name:"Salvar logo"})));
 expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível salvar");
 expect(screen.getByRole("button",{name:"Salvar logo"})).toBeEnabled();
 expect(screen.getByAltText("Logo de Comércio A")).toHaveAttribute("src",old);
});
it("switching sponsor discards pending logo preview",async()=>{
 const view=render(<MerchantPicker {...props}/>);await choose();view.rerender(<MerchantPicker {...props} value={b.id}/>);
 expect(screen.queryByText("Prévia da nova logo")).not.toBeInTheDocument();expect(mocks.save).not.toHaveBeenCalled();
});
it("hides the new action outside editing or with no merchant",()=>{
 const view=render(<MerchantPicker {...props} allowLogoChange={false}/>);expect(screen.queryByRole("button",{name:"Alterar logo"})).not.toBeInTheDocument();
 view.rerender(<MerchantPicker {...props} value=""/>);expect(screen.queryByRole("button",{name:"Alterar logo"})).not.toBeInTheDocument();
});
it("disables editing offline",()=>{
 mocks.store.mockReturnValue({data:{merchants:[a]},canEdit:false,updateMerchant:mocks.save,addMerchant:mocks.add});
 render(<MerchantPicker {...props}/>);expect(screen.getByRole("button",{name:"Alterar logo"})).toBeDisabled();
});
