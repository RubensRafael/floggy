type Expression = 'neutral' | 'confused' | 'happy' | 'sad';

interface FrogMascotProps {
  expression?: Expression;
  size?: number;
  className?: string;
}

const BODY_FILL = '#3fae67';
const DARK_COLOR = '#12271a';

export function FrogMascot({
  expression = 'neutral',
  size = 120,
  className,
}: FrogMascotProps) {
  let leftPupilX = 38;
  let leftPupilY = 34;
  let rightPupilX = 82;
  let rightPupilY = 34;
  let mouthPath = 'M46 78 Q60 84 74 78';
  let mouthFill = 'none';

  if (expression === 'confused') {
    leftPupilX = 41;
    leftPupilY = 37;
    rightPupilX = 78;
    rightPupilY = 32;
    mouthPath = 'M48 80 Q56 76 62 80 Q68 84 74 79';
  } else if (expression === 'happy') {
    mouthPath = 'M42 76 Q60 92 80 76 Q60 90 42 76 Z';
    mouthFill = DARK_COLOR;
  } else if (expression === 'sad') {
    mouthPath = 'M46 82 Q60 74 74 82';
  }

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      style={{ display: 'block', overflow: 'visible' }}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="70" rx="30" ry="24" fill={BODY_FILL} />
      <circle cx="38" cy="36" r="16" fill={BODY_FILL} />
      <circle cx="82" cy="36" r="16" fill={BODY_FILL} />
      <circle cx="38" cy="34" r="9" fill="#ffffff" />
      <circle cx="82" cy="34" r="9" fill="#ffffff" />
      <circle cx={leftPupilX} cy={leftPupilY} r="4" fill={DARK_COLOR} />
      <circle cx={rightPupilX} cy={rightPupilY} r="4" fill={DARK_COLOR} />
      {expression === 'confused' && (
        <>
          <path
            d="M28 22 Q34 16 42 20"
            stroke={DARK_COLOR}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M76 24 Q84 14 92 20"
            stroke={DARK_COLOR}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
          />
          <text x="98" y="14" fontSize="16" fontWeight="700" fill={DARK_COLOR}>
            ?
          </text>
        </>
      )}
      <path
        d={mouthPath}
        stroke={DARK_COLOR}
        strokeWidth={2.5}
        fill={mouthFill}
        strokeLinecap="round"
      />
    </svg>
  );
}
