import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { OnboardingSlide } from '@/features/auth/use-onboarding';

type OnboardingArtProps = {
  slide: OnboardingSlide;
  accessibilityLabel: string;
};

export function OnboardingArt({
  slide,
  accessibilityLabel,
}: OnboardingArtProps) {
  return (
    <View className="w-full" style={{ aspectRatio: 260 / 160 }}>
      <Svg
        viewBox="0 0 260 160"
        width="100%"
        height="100%"
        fill="none"
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
      >
        {slide === 'fleet' ? <FleetArt /> : null}
        {slide === 'booking' ? <BookingArt /> : null}
        {slide === 'contract' ? <ContractArt /> : null}
      </Svg>
    </View>
  );
}

function FleetArt() {
  return (
    <>
      <Rect x={20} y={128} width={220} height={2} rx={1} fill="#2A2A2A" />
      <Rect x={24} y={64} width={28} height={3} rx={1.5} fill="#FFAA00" />
      <Rect x={34} y={76} width={18} height={3} rx={1.5} fill="#5F5E5E" />
      <Path
        d="M52 106C52 94.9543 60.9543 86 72 86H196C209.255 86 220 96.7452 220 110V114C220 116.209 218.209 118 216 118H56C53.7909 118 52 116.209 52 114V106Z"
        fill="#FFFFFF"
      />
      <Path
        d="M84 86L104 54C106.5 50 110.8 48 115.5 48H158C163.5 48 168.5 50.8 171.5 55.5L190 86H84Z"
        fill="#2A2A2A"
      />
      <Path
        d="M94 82L109 57C110.3 54.8 112.7 53.5 115.2 53.5H136V82H94Z"
        fill="#121212"
      />
      <Path
        d="M142 53.5H157C160.2 53.5 163.2 55.2 164.8 57.9L179 82H142V53.5Z"
        fill="#121212"
      />
      <Rect x={204} y={94} width={16} height={6} rx={3} fill="#FFAA00" />
      <Rect x={64} y={98} width={36} height={3} rx={1.5} fill="#FFAA00" />
      <Circle
        cx={88}
        cy={118}
        r={18}
        fill="#121212"
        stroke="#FFFFFF"
        strokeWidth={4}
      />
      <Circle cx={88} cy={118} r={6} fill="#FFAA00" />
      <Circle
        cx={184}
        cy={118}
        r={18}
        fill="#121212"
        stroke="#FFFFFF"
        strokeWidth={4}
      />
      <Circle cx={184} cy={118} r={6} fill="#FFAA00" />
    </>
  );
}

function BookingArt() {
  return (
    <>
      <Rect
        x={44}
        y={28}
        width={116}
        height={106}
        rx={10}
        fill="#121212"
        stroke="#2A2A2A"
        strokeWidth={3}
      />
      <Path
        d="M44 38C44 32.4772 48.4772 28 54 28H150C155.523 28 160 32.4772 160 38V54H44V38Z"
        fill="#2A2A2A"
      />
      <Rect x={70} y={20} width={8} height={16} rx={4} fill="#FFFFFF" />
      <Rect x={126} y={20} width={8} height={16} rx={4} fill="#FFFFFF" />
      <Rect x={60} y={68} width={16} height={14} rx={3} fill="#2A2A2A" />
      <Rect x={84} y={68} width={16} height={14} rx={3} fill="#FFAA00" />
      <Rect x={108} y={68} width={16} height={14} rx={3} fill="#FFAA00" />
      <Rect x={132} y={68} width={16} height={14} rx={3} fill="#FFAA00" />
      <Rect x={60} y={90} width={16} height={14} rx={3} fill="#2A2A2A" />
      <Rect x={84} y={90} width={16} height={14} rx={3} fill="#2A2A2A" />
      <Rect x={108} y={90} width={16} height={14} rx={3} fill="#2A2A2A" />
      <Rect x={132} y={90} width={16} height={14} rx={3} fill="#2A2A2A" />
      <Rect x={60} y={112} width={40} height={8} rx={4} fill="#5F5E5E" />
      <G transform="translate(148, 56)">
        <Rect x={14} y={0} width={44} height={58} rx={12} fill="#FFFFFF" />
        <Circle cx={36} cy={18} r={7} fill="#121212" />
        <Rect x={26} y={34} width={20} height={6} rx={3} fill="#FFAA00" />
        <Rect x={31} y={58} width={10} height={30} rx={2} fill="#ADABAA" />
        <Rect x={41} y={70} width={8} height={5} rx={1} fill="#ADABAA" />
        <Rect x={41} y={79} width={6} height={5} rx={1} fill="#ADABAA" />
      </G>
    </>
  );
}

function ContractArt() {
  return (
    <>
      <Rect
        x={68}
        y={18}
        width={112}
        height={126}
        rx={10}
        fill="#121212"
        stroke="#2A2A2A"
        strokeWidth={3}
      />
      <Rect x={84} y={34} width={44} height={10} rx={5} fill="#FFAA00" />
      <Rect x={84} y={56} width={80} height={5} rx={2.5} fill="#FFFFFF" />
      <Rect x={84} y={68} width={64} height={4} rx={2} fill="#5F5E5E" />
      <Rect x={84} y={78} width={72} height={4} rx={2} fill="#5F5E5E" />
      <Rect x={84} y={94} width={80} height={34} rx={6} fill="#FFFFFF" />
      <Path
        d="M94 115C98 106 104 105 107 113C109 118 114 104 119 108C123 111 124 116 130 112C136 108 144 109 152 112"
        stroke="#121212"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M174 88L198 64L206 72L182 96L170 100L174 88Z" fill="#FFAA00" />
    </>
  );
}
