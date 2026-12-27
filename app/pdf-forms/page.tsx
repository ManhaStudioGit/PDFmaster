"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import { Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import DocumentPane, { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { fillForm, readForm, type FormField, type FormValues } from "../lib/formFields";
import { count, pdfFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { useOnePdf } from "../lib/useOnePdf";
import FieldBox from "./FieldBox";

const TOOL = findTool("/pdf-forms");
const STEPS = [
  { title: "Choose a form", text: "Pick a PDF with fields, or drop it on the page." },
  { title: "Fill in the fields", text: "Type on the page. Press Tab to go to the next field." },
  { title: "Save", text: "Keep the answers changeable, or lock them." },
];
const QUESTIONS = [
  { title: "Are my answers uploaded?", text: "No. The tool runs in your browser, so the form and your answers stay on your device." },
  { title: "My form has no fields. What now?", text: "Some forms are only drawn lines. Use Edit PDF to type anywhere on those." },
  { title: "Can I sign it?", text: "Yes. Fill it in here first, save it, then go on with Sign PDF." },
];
const isEmpty = (value: string | string[]) => value.length === 0;
/** Letters outside Western Europe. Other programs may not have a font for them in the form. */
const RARE = /[^\u0000-\u024f\u2010-\u2027\u20ac\u2122]/;

export default function FormsPage() {
  const [fields, setFields] = useState<FormField[] | null>(null);
  const history = useHistory<FormValues>({});
  const values = history.value;
  const { reset } = history;
  const [lock, setLock] = useState(false);
  const pdf = useOnePdf({ suffix: "-filled", onOpen: () => { setFields(null); reset({}); } });
  const { source, pages, previews, saved } = pdf;
  const document = source?.pdf;

  useEffect(() => {
    if (!document) return;
    let cancelled = false;
    readForm(document).then((form) => {
      if (cancelled) return;
      setFields((known) => {
        // Coming back to the page opens the file again, and the answers stay.
        if (!known) reset(form.values);
        return form.fields;
      });
    }).catch((error) => { console.error(error); if (!cancelled) setFields([]); });
    return () => { cancelled = true; };
  }, [document, reset]);

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Fill in a form on your screen, without printing it." description="Choose one form. You fill in its fields next."
        steps={STEPS} questions={QUESTIONS} next={["/sign-pdf", "/edit-pdf", "/protect-pdf", "/compress"]}
      />
    );
  }

  const names = [...new Set((fields ?? []).filter((field) => !field.readOnly).map((field) => field.name))];
  const filled = names.filter((name) => !isEmpty(values[name] ?? "")).length;
  const missing = [...new Set((fields ?? []).filter((field) => field.required && !field.readOnly && isEmpty(values[field.name] ?? "")).map((field) => field.label))];
  const rare = names.some((name) => RARE.test([values[name] ?? ""].flat().join("")));
  const fileName = pdfFileName(pdf.name, "filled-form");
  const rareNote = rare && <Warning>Some answers use letters, such as Bangla, that other programs may not show in a form. Open the saved file and check it.</Warning>;

  if (saved.finished) {
    return (
      <FinishedView tool={TOOL} {...saved.finished} fileName={fileName} contents={count(filled, "answer")} pages={[]} backLabel="Back to the form" onBack={saved.clear} onNewFile={pdf.close}>
        {rareNote}
        <p className="text-muted">{lock ? "The answers are part of the pages now and can't be changed." : "The answers can still be changed by anyone who has the file."}</p>
      </FinishedView>
    );
  }

  const none = fields !== null && names.length === 0;
  const settings = (
    <>
      {none && (
        <Warning>
          <strong className="font-semibold">This PDF has no fields to fill in.</strong>{" "}
          You can still type on it with <Link href="/edit-pdf" className="font-semibold underline">Edit PDF</Link>.
        </Warning>
      )}
      <div>
        <PanelTitle>Your answers</PanelTitle>
        <dl className="mt-1.5">
          <Fact label="Filled in">{fields === null ? "Looking for fields" : `${filled} of ${names.length}`}</Fact>
          <Fact label="Still needed">{missing.length}</Fact>
        </dl>
        {missing.length > 0 && <p className="mt-2 line-clamp-3 text-sm text-muted">{missing.slice(0, 6).join(", ")}</p>}
      </div>
      {rareNote}
      <Switch label="Lock the answers" hint="Nobody can change them in the new file" checked={lock} onChange={setLock} />
      <FileNameField value={pdf.name} onChange={pdf.setName} />
      <Tip icon={Info}>Press Tab to go to the next field, and Space to tick a box.</Tip>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={none ? "No fields found" : `${filled} of ${count(names.length, "field")} filled in`}
          detail={<span className="max-md:hidden">{missing.length > 0 ? `${count(missing.length, "field")} still needed` : "Your original file does not change"}</span>}
        >
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton saving={saved.saving} progress={null} disabled={names.length === 0} onClick={() => saved.save(() => fillForm(source.pdf, fields!, values, lock))}>Save PDF</SaveButton>
        </ActionBar>
      )}
    >
      <DocumentPane
        pdf={pdf}
        note={(page) => {
          const here = new Set((fields ?? []).filter((field) => field.page === page.index + 1).map((field) => field.name)).size;
          return here ? count(here, "field") : "";
        }}
        renderPage={(page, scale) => (
          <DocumentPage page={page} scale={scale} pdf={source.pdf} preview={previews[page.id]}>
            {(fields ?? []).filter((field) => field.page === page.index + 1).map((field) => (
              <FieldBox
                key={field.id} field={field} scale={scale} value={values[field.name] ?? ""}
                onChange={(value) => history.change((prev) => (prev[field.name] === value ? prev : { ...prev, [field.name]: value }))}
              />
            ))}
          </DocumentPage>
        )}
      />
    </WorkArea>
  );
}
