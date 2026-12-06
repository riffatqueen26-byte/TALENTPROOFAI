
export function renderSkillRadar(skillStats) {
    const container = document.getElementById("skillRadar");

    if (!container) return;

    const size = 420;
    const center = size / 2;
    const radius = 135;

    const axes = [
        { name: "Digital Marketing", short: "Digital Marketing" },
        { name: "Graphic Designing", short: "Graphic Designing" },
        { name: "Website Designing", short: "Website Designing" },
        { name: "Video Editing", short: "Video Editing" }
    ];

    const values = axes.map(axis => {
        const skill = skillStats.find(item => item.name === axis.name);
        return skill?.average ?? 0;
    });

    function point(index, value) {
        const angle = (-Math.PI / 2) + index * (2 * Math.PI / 4);
        const distance = radius * value / 100;

        return {
            x: center + Math.cos(angle) * distance,
            y: center + Math.sin(angle) * distance
        };
    }

    function polygon(scale) {
        return axes.map((axis, index) => {
            const p = point(index, scale);
            return `${p.x},${p.y}`;
        }).join(" ");
    }

    const grid = [20, 40, 60, 80, 100].map(level => `
        <polygon
            points="${polygon(level)}"
            fill="none"
            stroke="#34445B"
            stroke-width="1"
        />
    `).join("");

    const axesLines = axes.map((axis, index) => {
        const p = point(index, 100);

        return `
            <line
                x1="${center}"
                y1="${center}"
                x2="${p.x}"
                y2="${p.y}"
                stroke="#52647D"
                stroke-width="1"
            />
        `;
    }).join("");

    const labels = axes.map((axis, index) => {
        const angle = (-Math.PI / 2) + index * (2 * Math.PI / 4);
        const x = center + Math.cos(angle) * 178;
        const y = center + Math.sin(angle) * 178;

        const anchor = x < center - 10
            ? "end"
            : x > center + 10
                ? "start"
                : "middle";

        const value = values[index];

        return `
            <text
                x="${x}"
                y="${y}"
                fill="#F5F7FF"
                font-size="11"
                text-anchor="${anchor}"
                dominant-baseline="middle"
                font-weight="600"
            >${axis.short}</text>

            <text
                x="${x}"
                y="${y + 16}"
                fill="#FF9638"
                font-size="12"
                text-anchor="${anchor}"
                dominant-baseline="middle"
                font-weight="bold"
            >${value}%</text>
        `;
    }).join("");

    const radarPoints = axes.map((axis, index) => {
        const p = point(index, values[index]);

        return `
            <circle
                cx="${p.x}"
                cy="${p.y}"
                r="5"
                fill="#FF9638"
                stroke="#FFFFFF"
                stroke-width="1.5"
            />
        `;
    }).join("");

    const dataPolygon = axes.map((axis, index) => {
        const p = point(index, values[index]);
        return `${p.x},${p.y}`;
    }).join(" ");

    container.innerHTML = `
        <div class="radar-chart-wrap">
            <svg
                viewBox="0 0 ${size} ${size}"
                role="img"
                aria-label="Radar chart showing performance across four skills"
            >
                ${grid}
                ${axesLines}

                <polygon
                    points="${dataPolygon}"
                    fill="#FF9638"
                    fill-opacity="0.25"
                    stroke="#FF9638"
                    stroke-width="3"
                    stroke-linejoin="round"
                />

                ${radarPoints}
                ${labels}
            </svg>
        </div>

        <div class="radar-legend">
            <span class="radar-dot"></span>
            <span>Your Assessment Performance</span>
        </div>
    `;
}
