"use client";

import { useState } from "react";
import { useUsage } from "../../components/UsageProvider";
import Button from "../../components/ui/Button";
import { Choices, Switch } from "../../components/ui/Controls";
import Dialog from "../../components/ui/Dialog";
import { useCounting } from "../../lib/useActivity";
import { useTheme } from "../../lib/useTheme";
import { Card, PageHead } from "../parts";

export default function Preferences() {
  const { owner } = useUsage();
  const { choice, choose } = useTheme();
  const { counting, setCounting, forget } = useCounting(owner);
  const [asking, setAsking] = useState(false);
  const [forgotten, setForgotten] = useState(false);
  return (
    <>
      <PageHead title="Preferences" intro="Changes are saved at once, in this browser." />
      <div className="grid items-start gap-4 lg:gap-5 xl:grid-cols-2">
        <Card title="Colors">
          <Choices
            label="Colors" hideLabel value={choice} onChange={choose}
            options={[{ value: "device", label: "Like this device", hint: "Changes when the device does" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
          />
        </Card>
        <Card title="Usage counts">
          <Switch label="Count the files I save" hint="Only how many, with which tool and on which day. Never file names." checked={counting} onChange={setCounting} />
          <p className="mt-3 text-[15px] text-muted">The counts stay in this browser and are not sent to us. The free files of the five limited tools are always counted.</p>
          <Button onClick={() => setAsking(true)} className="mt-5 max-sm:w-full">Delete my counts</Button>
          <p role="status" className="mt-3 font-semibold empty:hidden">{forgotten && "Your counts are deleted."}</p>
        </Card>
      </div>
      <Dialog title="Delete your counts?" open={asking} onClose={() => setAsking(false)}>
        <p>The charts on the Usage page start again from zero. This can&apos;t be undone. Your free files stay as they are.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <Button onClick={() => setAsking(false)}>Keep them</Button>
          <Button
            kind="danger"
            onClick={() => {
              forget();
              setForgotten(true);
              setAsking(false);
            }}
          >
            Delete counts
          </Button>
        </div>
      </Dialog>
    </>
  );
}
