import { MessageCircle } from 'lucide-react';

/** The search assistant's mark: a plain chat symbol. */
export default function DoraAvatar() {
  return <span className="dora-avatar" aria-hidden="true"><MessageCircle size={20} strokeWidth={1.9} /></span>;
}
