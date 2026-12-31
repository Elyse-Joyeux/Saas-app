import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export type Faq = { q: string; a: React.ReactNode };

export default function FaqList({ items }: { items: Faq[] }) {
  return (
    <Accordion className="surface-card px-5">
      {items.map((item, i) => (
        <AccordionItem key={i} value={`faq-${i}`}>
          <AccordionTrigger className="text-left text-base font-semibold text-white">{item.q}</AccordionTrigger>
          <AccordionContent className="text-sm leading-relaxed text-slate-300">{item.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
