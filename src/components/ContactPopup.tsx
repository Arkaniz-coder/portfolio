import { MessageCircle } from "lucide-react";

const ContactPopup = ({ onClose }: { onClose: () => void }) => (
  <>
    {/* Voile derrière la fenêtre : un clic dessus la referme */}
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
      style={{ animation: "backdrop-fade-in 0.2s ease forwards" }}
      onClick={onClose}
    />

    {/* Fenêtre de contact */}
    <div
      className="fixed bottom-24 right-6 z-50 w-[calc(100vw-3rem)] max-w-sm glass rounded-2xl p-6 shadow-[0_8px_40px_rgba(0,0,0,0.5)]"
      style={{ animation: "popup-slide-up 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards" }}
    >
      <h3 className="text-lg font-bold uppercase tracking-[-0.02em] mb-2">Un projet en tête ?</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Discutons-en ensemble. Écrivez-moi sur WhatsApp, je vous réponds sous 24h.
      </p>

      <div className="space-y-3">
        <a
          href="https://wa.me/33744882821"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:border-primary/60 hover:bg-primary/5 transition-all duration-300 group"
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
            <MessageCircle className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-mono text-sm font-semibold uppercase tracking-[0.04em]">WhatsApp</div>
            <div className="text-xs text-muted-foreground">Réponse rapide</div>
          </div>
        </a>

      </div>
    </div>
  </>
);

export default ContactPopup;
