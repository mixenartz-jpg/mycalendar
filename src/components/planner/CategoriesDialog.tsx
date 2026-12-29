"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { Field, inputClass } from "@/components/ui/Field";
import type { PlannerActions } from "@/data/mutations";
import type { Category } from "@/data/types";
import { DEFAULT_SUBJECT } from "@/lib/subjects";
import { ColorPicker } from "./CategoryFields";
import { usePlannerContext } from "./PlannerContext";

const MAX_NAME_LENGTH = 40;
const lower = (text: string): string => text.toLocaleLowerCase("tr");

interface CategoryFormProps {
  initial: Category;
  isNew: boolean;
  takenNames: string[];
  onSave: (category: Category) => Promise<boolean>;
  onDelete: () => void;
  onCancel: () => void;
}

function CategoryForm({ initial, isNew, takenNames, onSave, onDelete, onCancel }: CategoryFormProps) {
  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState(initial.color);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isDefault = initial.name === DEFAULT_SUBJECT;
  const isTaken = takenNames.some((taken) => lower(taken) === lower(name.trim()));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || isTaken) return;
    setIsSaving(true);
    const isSaved = await onSave({ ...initial, name: name.trim(), color });
    if (!isSaved) setIsSaving(false);
  }

  if (isDeleting) {
    return (
      <>
        <p>
          <strong className="font-semibold">{initial.name}</strong> silinsin mi? İçindeki görevler ve rutinler silinmez,{" "}
          {DEFAULT_SUBJECT} kategorisine geçer.
        </p>
        <DialogFooter>
          <Button variant="plain" onClick={() => setIsDeleting(false)}>Vazgeç</Button>
          <Button variant="danger" onClick={onDelete}>Kategoriyi sil</Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <Field label={isDefault ? "Ad (bu kategorinin adı değişmez)" : "Ad"}>
        <input
          className={`${inputClass} disabled:opacity-60`}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          required
          disabled={isDefault}
          placeholder="Gitar"
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      {isTaken && <p role="alert" className="text-sm text-danger">Bu adda bir kategori zaten var.</p>}
      <ColorPicker value={color} onChange={(next) => next && setColor(next)} />
      <DialogFooter>
        {!isNew && !isDefault && <Button variant="danger" className="mr-auto" onClick={() => setIsDeleting(true)}>Sil</Button>}
        <Button variant="plain" onClick={onCancel}>Vazgeç</Button>
        <Button type="submit" disabled={isSaving || isTaken}>Kaydet</Button>
      </DialogFooter>
    </form>
  );
}

const NEW_POSITION = 100;

export function CategoriesDialog({ actions, onClose }: { actions: PlannerActions; onClose: () => void }) {
  const { categories } = usePlannerContext();
  const [open, setOpen] = useState<Category | null>(null);
  const isNew = open !== null && !categories.some((category) => category.id === open.id);

  if (!open) {
    return (
      <Dialog title="Kategoriler" onClose={onClose}>
        <ul className="-mx-2.5 grid grid-cols-2">
          {categories.map((category) => (
            <li key={category.id}>
              <button
                type="button"
                data-color={category.color}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left font-medium transition-colors duration-150 hover:bg-raised"
                onClick={() => setOpen(category)}
              >
                <span className="size-4 shrink-0 rounded-[5px] bg-subject" aria-hidden />
                <span className="min-w-0 truncate">{category.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="plain" onClick={onClose}>Kapat</Button>
          <Button onClick={() => setOpen({ id: crypto.randomUUID(), name: "", color: "blue", position: NEW_POSITION })}>
            Kategori ekle
          </Button>
        </DialogFooter>
      </Dialog>
    );
  }
  return (
    <Dialog title={isNew ? "Kategori ekle" : "Kategoriyi düzenle"} onClose={onClose}>
      <CategoryForm
        key={open.id}
        initial={open}
        isNew={isNew}
        takenNames={categories.filter((category) => category.id !== open.id).map((category) => category.name)}
        onCancel={() => setOpen(null)}
        onDelete={() => {
          void actions.deleteCategory(open.id);
          setOpen(null);
        }}
        onSave={async (category) => {
          const isSaved = await actions.saveCategory(category);
          if (isSaved) setOpen(null);
          return isSaved;
        }}
      />
    </Dialog>
  );
}
