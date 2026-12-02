export interface StreamingNetworkConfig {
  id: string;
  name: string;
  tagline: string;
  logoSrc: string;
  logoFilterClass: string;
  accentHex: string;
  glowBg: string;
  networkId: number;
  providerId: number;
}

export const STREAMING_NETWORKS: StreamingNetworkConfig[] = [
  {
    id: "netflix",
    name: "Netflix",
    tagline: "Original series, thrillers, and global blockbusters.",
    logoSrc: "/logos/netflix.png",
    logoFilterClass: "brightness-110",
    accentHex: "#E50914",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(229, 9, 20, 0.24), transparent 58%)",
    networkId: 213,
    providerId: 8,
  },
  {
    id: "disney",
    name: "Disney+",
    tagline: "Disney, Pixar, Marvel, Star Wars & National Geographic.",
    logoSrc: "/logos/disney.png",
    logoFilterClass: "brightness-0 invert",
    accentHex: "#38BDF8",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(17, 60, 207, 0.34), transparent 60%)",
    networkId: 2739,
    providerId: 337,
  },
  {
    id: "prime",
    name: "Prime Video",
    tagline: "Amazon Originals, acclaimed series, and hit cinema.",
    logoSrc: "/logos/prime.png",
    logoFilterClass: "brightness-110",
    accentHex: "#00A8E1",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(0, 168, 225, 0.25), transparent 58%)",
    networkId: 1024,
    providerId: 9,
  },
  {
    id: "hbo",
    name: "HBO Max",
    tagline: "Prestige HBO Originals, DC, and Warner Bros. releases.",
    logoSrc: "/logos/hbo.png",
    logoFilterClass: "invert hue-rotate-180 brightness-110",
    accentHex: "#A855F7",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(147, 51, 234, 0.26), transparent 58%)",
    networkId: 3186,
    providerId: 1899,
  },
  {
    id: "apple",
    name: "Apple TV+",
    tagline: "Visionary Apple Originals and award-winning storytelling.",
    logoSrc: "/logos/apple.png",
    logoFilterClass: "brightness-0 invert",
    accentHex: "#F4F4F5",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(244, 244, 245, 0.14), transparent 58%)",
    networkId: 2552,
    providerId: 350,
  },
  {
    id: "paramount",
    name: "Paramount+",
    tagline: "Mountain of entertainment, blockbusters, and live hits.",
    logoSrc: "/logos/paramount.png",
    logoFilterClass: "brightness-125",
    accentHex: "#3B82F6",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(0, 100, 255, 0.28), transparent 58%)",
    networkId: 4330,
    providerId: 531,
  },
  {
    id: "hulu",
    name: "Hulu",
    tagline: "Current-season hits, FX originals, and acclaimed films.",
    logoSrc: "/logos/hulu.png",
    logoFilterClass: "brightness-105",
    accentHex: "#1CE783",
    glowBg:
      "radial-gradient(circle at 22% 50%, rgba(28, 231, 131, 0.18), transparent 58%)",
    networkId: 453,
    providerId: 15,
  },
];

export function getStreamingNetworkById(id: string): StreamingNetworkConfig {
  const key = (id || "netflix").toLowerCase();
  return (
    STREAMING_NETWORKS.find((n) => n.id === key) || STREAMING_NETWORKS[0]
  );
}

