import { permanentRedirect } from 'next/navigation';

/** The old 3D tour. Its links now lead to the plain guide. */
export default function ExperiencePage() {
  permanentRedirect('/how-it-works');
}
