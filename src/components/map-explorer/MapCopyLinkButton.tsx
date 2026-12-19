import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

/** Copies the current page URL, including map filter search params. */
export function MapCopyLinkButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      className="font-mono text-[10px] uppercase"
      onClick={() => {
        if (typeof window === 'undefined') return
        void navigator.clipboard.writeText(window.location.href).then(
          () => toast.success('Enlace copiado'),
          () => toast.error('No se pudo copiar el enlace'),
        )
      }}
    >
      Copiar enlace
    </Button>
  )
}
