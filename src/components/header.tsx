import { PenSquare } from 'lucide-react';
import { APP_NAME } from '@/assets/branding';

export function Header() {
  return (
    <header className="py-4 px-4 md:px-6 border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto flex items-center gap-3">
        <div className="bg-primary p-2 rounded-lg">
          <PenSquare className="h-6 w-6 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold font-headline text-foreground">
          {APP_NAME}
        </h1>
      </div>
    </header>
  );
}
