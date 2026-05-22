"use client";

import { useState } from "react";
import LearnerProfile from "@/models/LearnerProfile";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Pencil, User } from "lucide-react";
import endpoints from "@/config/endpoints";
import LearnerForm, { LearnerFormValues } from "@/features/registry/LearnerForm";
import RemoveLearnerDialog from "@/features/registry/RemoveLearnerDialog";
import { useLearners } from "@/features/registry/useLearners";
import { cn } from "@/lib/utils";

const emptyFormValues: LearnerFormValues = {
  id: "",
  fname: "",
  lname: "",
  course: "",
  year: 1,
  profile_image: null,
};

function PanelHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="border-b px-6 py-4">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </header>
  );
}

export default function DirectoryView() {
  const { isPending, isError, data, error, refetch } = useLearners();
  const [editingLearner, setEditingLearner] = useState<LearnerProfile | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const resetToAdd = () => setEditingLearner(null);

  const handleSubmit = async (values: LearnerFormValues) => {
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append("fname", values.fname);
      formData.append("lname", values.lname);
      formData.append("course", values.course);
      formData.append("year", values.year.toString());

      if (values.profile_image instanceof File) {
        formData.append("profile_image", values.profile_image);
      }

      const isEdit = Boolean(editingLearner);
      if (isEdit) {
        const originalId = String(editingLearner!.id);
        if (values.id.trim() !== originalId) {
          formData.append("new_id", values.id.trim());
        }
      } else {
        formData.append("id", values.id.trim());
      }

      const url = isEdit
        ? `${endpoints.base_url}/student/${editingLearner!.id}`
        : `${endpoints.base_url}/student/`;

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        body: formData,
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          body.error || (isEdit ? "Failed to update learner" : "Failed to register learner")
        );
      }

      await refetch();
      toast.success(
        editingLearner ? "Learner updated successfully" : "Learner registered successfully"
      );
      resetToAdd();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="container mx-auto px-4 py-10">
      {isPending && (
        <p className="mb-6 text-lg text-muted-foreground">Fetching registry...</p>
      )}

      {isError && (
        <p className="mb-6 text-lg text-destructive">
          Error: {error?.message ?? "Unknown error"}
        </p>
      )}

      {!isPending && !isError && (
        <div className="grid items-start gap-8 lg:grid-cols-[380px_minmax(0,1fr)]">
          <aside className="sticky top-6 overflow-hidden rounded-md border bg-card">
            <PanelHeader
              title={editingLearner ? "Edit Student" : "Register Student"}
              description={
                editingLearner
                  ? `Update details for ${editingLearner.fname} ${editingLearner.lname}.`
                  : "Enter a student ID and details to add a new record."
              }
            />
            <div className="p-6">
              <LearnerForm
                key={editingLearner?.id ?? "add"}
                initialData={editingLearner ?? emptyFormValues}
                onSubmit={handleSubmit}
                onCancel={editingLearner ? resetToAdd : undefined}
                isLoading={isSaving}
                mode={editingLearner ? "edit" : "add"}
              />
            </div>
          </aside>

          <section className="overflow-hidden rounded-md border">
            <PanelHeader
              title="Student Records"
              description={`${data.length} student${data.length === 1 ? "" : "s"} in the registry.`}
            />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Student ID</TableHead>
                  <TableHead className="w-[80px]">Portrait</TableHead>
                  <TableHead>Given Name</TableHead>
                  <TableHead>Family Name</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((learner) => (
                  <TableRow
                    key={learner.id}
                    className={cn(editingLearner?.id === learner.id && "bg-muted/60")}
                  >
                    <TableCell className="font-medium">{learner.id}</TableCell>
                    <TableCell>
                      <Avatar className="size-10">
                        <AvatarImage
                          src={
                            learner.profile_image
                              ? `${endpoints.base_url}${learner.profile_image}`
                              : undefined
                          }
                        />
                        <AvatarFallback>
                          <User className="size-6" />
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell>{learner.fname}</TableCell>
                    <TableCell>{learner.lname}</TableCell>
                    <TableCell>{learner.course}</TableCell>
                    <TableCell>{learner.year}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditingLearner(learner)}
                          aria-label={`Edit ${learner.fname} ${learner.lname}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <RemoveLearnerDialog
                          learner={learner}
                          onDeleted={() => {
                            refetch();
                            if (editingLearner?.id === learner.id) {
                              resetToAdd();
                            }
                          }}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center">
                      No records in the registry.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </section>
        </div>
      )}
    </main>
  );
}
