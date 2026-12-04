interface GardenFenceProps {
  side: 'left' | 'right';
}

export function GardenFence({ side }: GardenFenceProps) {
  const isLeft = side === 'left';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 bottom-0 z-10 w-6 sm:w-9 ${
        isLeft ? 'left-0' : 'right-0'
      }`}
    >
      <div
        className="absolute top-0 bottom-0 w-full"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 32' width='24' height='32' shape-rendering='crispEdges'%3E%3Crect x='0' y='8' width='24' height='4' fill='%238B542F'/%3E%3Crect x='0' y='8' width='24' height='1' fill='%23493323'/%3E%3Crect x='0' y='11' width='24' height='1' fill='%23493323'/%3E%3Crect x='0' y='21' width='24' height='4' fill='%238B542F'/%3E%3Crect x='0' y='21' width='24' height='1' fill='%23493323'/%3E%3Crect x='0' y='24' width='24' height='1' fill='%23493323'/%3E%3Crect x='4' y='3' width='6' height='27' fill='%23FFF2D5'/%3E%3Crect x='5' y='1' width='4' height='2' fill='%23FFF2D5'/%3E%3Crect x='3' y='3' width='1' height='27' fill='%23493323'/%3E%3Crect x='10' y='3' width='1' height='27' fill='%23493323'/%3E%3Crect x='5' y='0' width='4' height='1' fill='%23493323'/%3E%3Crect x='4' y='1' width='1' height='2' fill='%23493323'/%3E%3Crect x='9' y='1' width='1' height='2' fill='%23493323'/%3E%3Crect x='14' y='3' width='6' height='27' fill='%23FFF2D5'/%3E%3Crect x='15' y='1' width='4' height='2' fill='%23FFF2D5'/%3E%3Crect x='13' y='3' width='1' height='27' fill='%23493323'/%3E%3Crect x='20' y='3' width='1' height='27' fill='%23493323'/%3E%3Crect x='15' y='0' width='4' height='1' fill='%23493323'/%3E%3Crect x='14' y='1' width='1' height='2' fill='%23493323'/%3E%3Crect x='19' y='1' width='1' height='2' fill='%23493323'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat-y',
          backgroundSize: '100% 36px',
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
}

export function TopPicketBorder() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 right-6 left-6 z-10 h-6 sm:right-9 sm:left-9"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 24' width='32' height='24' shape-rendering='crispEdges'%3E%3Crect x='0' y='9' width='32' height='3' fill='%238B542F'/%3E%3Crect x='0' y='16' width='32' height='3' fill='%238B542F'/%3E%3Crect x='3' y='3' width='6' height='19' fill='%23FFF2D5'/%3E%3Crect x='4' y='1' width='4' height='2' fill='%23FFF2D5'/%3E%3Crect x='2' y='3' width='1' height='19' fill='%23493323'/%3E%3Crect x='9' y='3' width='1' height='19' fill='%23493323'/%3E%3Crect x='4' y='0' width='4' height='1' fill='%23493323'/%3E%3Crect x='3' y='1' width='1' height='2' fill='%23493323'/%3E%3Crect x='8' y='1' width='1' height='2' fill='%23493323'/%3E%3Crect x='19' y='3' width='6' height='19' fill='%23FFF2D5'/%3E%3Crect x='20' y='1' width='4' height='2' fill='%23FFF2D5'/%3E%3Crect x='18' y='3' width='1' height='19' fill='%23493323'/%3E%3Crect x='25' y='3' width='1' height='19' fill='%23493323'/%3E%3Crect x='20' y='0' width='4' height='1' fill='%23493323'/%3E%3Crect x='19' y='1' width='1' height='2' fill='%23493323'/%3E%3Crect x='24' y='1' width='1' height='2' fill='%23493323'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'repeat-x',
        backgroundSize: '32px 24px',
        imageRendering: 'pixelated',
      }}
    />
  );
}
