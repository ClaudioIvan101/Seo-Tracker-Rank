interface ScoreGaugeProps {
    score: number;
    size?: number;
    strokeWidth?: number;
    label?: string;
}

export default function ScoreGauge({ score, size = 140, strokeWidth = 10, label }: ScoreGaugeProps) {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = (score / 100) * circumference;
    const offset = circumference - progress;

    const getColor = (s: number) => {
        if (s >= 80) return "#34C759"; // sys-green
        if (s >= 50) return "#FF9500"; // sys-orange
        return "#FF375F"; // sys-pink
    };

    const color = getColor(score);

    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative" style={{ width: size, height: size }}>
                <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
                    {/* Background circle */}
                    <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={strokeWidth} />
                    {/* Progress circle */}
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        style={{
                            strokeDasharray: circumference,
                            strokeDashoffset: offset,
                            transition: "stroke-dashoffset 1.4s cubic-bezier(.28,.11,.32,1), stroke 1.4s cubic-bezier(.28,.11,.32,1)",
                        }}
                    />
                </svg>
                {/* Score text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display font-semibold" style={{ fontSize: size * 0.28, color }}>
                        {score}
                    </span>
                </div>
            </div>
            {label && <span className="text-[13px] font-medium text-muted-foreground">{label}</span>}
        </div>
    );
}
