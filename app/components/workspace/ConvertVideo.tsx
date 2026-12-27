import { useState } from "react";
import { Choices } from "../ui/Controls";
import MediaTool, { type MediaToolProps } from "./MediaTool";
import { PanelTitle } from "./Workspace";
import { convertMedia } from "../../lib/media/engine";
import type { VideoFormat } from "../../lib/media/formats.ts";
import { VIDEO_QUALITY, type VideoQuality } from "../../lib/media/videoQuality.ts";
import { formatSize } from "../../lib/pageOrder";

type ConvertVideoProps = Pick<MediaToolProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  format: VideoFormat;
  /** Pictures stored in one of these ways are copied, so nothing is lost. */
  copies: string[];
};

/** A whole tool that saves a video as another kind of file. */
export default function ConvertVideo({ format, copies, ...tool }: ConvertVideoProps) {
  const [quality, setQuality] = useState<VideoQuality>("high");
  const isCopied = (codec?: string | null) => copies.includes(codec ?? "");
  return (
    <MediaTool
      {...tool} kind="video" ending={() => `.${format}`} contents={(media) => `${media.video!.width} × ${media.video!.height}`}
      summary={(media) => (isCopied(media.video?.codec) ? "The pictures are copied without loss" : `${formatSize(media.file.size)} becomes .${format}`)}
      make={({ file, video }, onProgress, signal) => convertMedia(
        file, { format, video: isCopied(video?.codec) ? {} : { encoding: { quality: VIDEO_QUALITY[quality].quality } } }, onProgress, signal,
      )}
      settings={({ video }) => (isCopied(video?.codec)
        ? <p>The pictures in this video already fit into this kind of file. They are copied as they are, so this is quick and nothing is lost.</p>
        : (
          <div>
            <PanelTitle>Quality</PanelTitle>
            <div className="mt-3">
              <Choices
                label="Quality" hideLabel value={quality} onChange={setQuality}
                options={(Object.keys(VIDEO_QUALITY) as VideoQuality[]).map((value) => ({ value, label: VIDEO_QUALITY[value].label, hint: VIDEO_QUALITY[value].hint }))}
              />
            </div>
          </div>
        ))}
    />
  );
}
