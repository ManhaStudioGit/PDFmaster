import { useState } from "react";
import ImageTool from "./ImageTool";
import { PictureFormat, encodeOptions, startFormat, type Format } from "./PictureFormat";
import type { ToolStartProps } from "./ToolStart";
import { PanelTitle } from "./Workspace";
import { convertPicture, type PictureType } from "../../lib/images/picture.ts";

type ConvertImagesProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  kinds: string;
  /** What the pictures can become. The first is chosen at the start. */
  types: PictureType[];
  seeThrough?: boolean;
  /** Something to know, below the settings. */
  children?: React.ReactNode;
};

/** A whole tool that saves pictures as another kind of file. */
export default function ConvertImages({ types, seeThrough, children, ...tool }: ConvertImagesProps) {
  const [format, setFormat] = useState<Format>(startFormat(types[0]));
  return (
    <ImageTool
      {...tool} compare keyOf={() => JSON.stringify(format)} convert={({ file }) => convertPicture(file, encodeOptions(format))}
      settings={() => (
        <>
          {(types.length > 1 || types[0] !== "image/png") && (
            <div>
              <PanelTitle>New format</PanelTitle>
              <div className="mt-3"><PictureFormat types={types} seeThrough={seeThrough} value={format} onChange={setFormat} /></div>
            </div>
          )}
          {children}
        </>
      )}
    />
  );
}
