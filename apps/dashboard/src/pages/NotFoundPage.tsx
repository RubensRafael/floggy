import { useNavigate } from 'react-router-dom';
import { FrogMascot } from '../components/FrogMascot';
import { Button } from '../components/Button';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 px-4 text-center">
      <FrogMascot expression="confused" size={150} />
      <div className="font-sans text-7xl leading-none font-bold text-primary">
        404
      </div>
      <div className="mb-4 text-base text-ink-muted">
        This page doesn&apos;t exist
      </div>
      <Button onClick={() => navigate('/')}>Back to Applications</Button>
    </div>
  );
}
