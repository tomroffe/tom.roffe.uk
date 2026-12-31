import type { CvData } from "../data";
import CvBody from "./CvBody";
import { PrintHeader } from "./Sidebar";

/** The whole CV. Shared by the public page and the admin preview. */
export default function CvView({ cv }: { cv: CvData }) {
  return (
    <div className="mx-4 flex grow flex-col gap-4 md:flex-row">
      <div className="relative container mx-auto max-w-7xl print:max-w-5xl">
        <PrintHeader cv={cv} />
        <CvBody cv={cv} />
        <p className="text-center text-xs text-gray-600">
          * Positions held during university studies
        </p>
      </div>
    </div>
  );
}
