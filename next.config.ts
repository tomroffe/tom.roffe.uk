import type { NextConfig } from "next";
import withFlowbiteReact from "flowbite-react/plugin/nextjs";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Every image is an SVG, which the optimiser cannot shrink. Leaving it off
  // also removes the /_next/image endpoint as an attack surface.
  images: { unoptimized: true },
};

export default withFlowbiteReact(nextConfig);
