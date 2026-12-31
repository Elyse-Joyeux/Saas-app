// Clerk widget styling for the sign-in and sign-up pages. The page draws the
// outer card (see .auth-shell), so Clerk's own card is flattened into it.
export const authAppearance = {
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none border-0 bg-transparent",
    card: "bg-transparent shadow-none border-0 p-0 gap-5",
    header: "hidden",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
    socialButtonsBlockButton:
      "h-11 rounded-[0.8rem] border border-white/10 bg-[#0f1838] text-white hover:bg-white/5",
    dividerLine: "bg-white/10",
    dividerText: "text-slate-400",
    formFieldLabel: "text-xs font-semibold text-white",
    formFieldInput:
      "h-11 rounded-[0.8rem] border border-white/10 bg-[#040a28] text-white placeholder:text-slate-500 focus:border-cyan-300/50",
    formButtonPrimary:
      "h-11 rounded-[0.8rem] bg-linear-to-r from-[#6b5bff] to-[#00e3fd] text-[#040a28] font-semibold shadow-none hover:brightness-110",
    footer: "bg-transparent bg-none border-0 shadow-none [&>*]:bg-transparent",
    footerAction: "bg-transparent justify-center",
    footerActionText: "text-slate-400",
    footerActionLink: "font-semibold text-cyan-300 hover:text-cyan-200",
  },
};
