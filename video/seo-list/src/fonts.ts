import { loadFont } from "@remotion/google-fonts/Anton";

// Anton ships a single weight (400). All text is uppercased via textTransform.
export const { fontFamily } = loadFont("normal", { subsets: ["latin"] });
