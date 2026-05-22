"use client";

import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import LearnerProfile from "@/models/LearnerProfile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldLabel,
  FieldContent,
  FieldError,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { programCatalog } from "@/config/programs";
import { Loader2, User } from "lucide-react";
import PortraitUpload from "@/components/ui/portrait-upload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import endpoints from "@/config/endpoints";
import { cn } from "@/lib/utils";

const learnerSchema = z.object({
  id: z.string().min(1, "Student ID is required"),
  lname: z.string().min(1, "Last name is required"),
  fname: z.string().min(1, "First name is required"),
  course: z.string().min(1, "Course is required"),
  year: z.number().min(1, "Year must be at least 1").max(5, "Year cannot exceed 5"),
  profile_image: z.any().optional(),
});

export type LearnerFormValues = z.infer<typeof learnerSchema>;

interface LearnerFormProps {
  initialData?: Partial<LearnerProfile> | LearnerFormValues;
  onSubmit: (data: LearnerFormValues) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  mode?: "add" | "edit";
}

export default function LearnerForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  mode = "add",
}: LearnerFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LearnerFormValues>({
    resolver: zodResolver(learnerSchema),
    defaultValues: {
      id: initialData?.id != null ? String(initialData.id) : "",
      lname: initialData?.lname || "",
      fname: initialData?.fname || "",
      course: initialData?.course || "",
      year: initialData?.year || 1,
      profile_image: initialData?.profile_image || null,
    },
  });

  const profileImage = watch("profile_image");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (profileImage instanceof File) {
      const url = URL.createObjectURL(profileImage);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    if (typeof profileImage === "string" && profileImage) {
      setPreviewUrl(`${endpoints.base_url}${profileImage}`);
    } else {
      setPreviewUrl(null);
    }
  }, [profileImage]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <Field>
        <FieldLabel>Student ID</FieldLabel>
        <FieldContent>
          <Input
            {...register("id")}
            placeholder="e.g. 2024-001"
            disabled={isLoading}
            autoComplete="off"
          />
        </FieldContent>
        <FieldError errors={[errors.id]} />
      </Field>

      <div className="mb-2 flex flex-col items-center gap-4">
        {previewUrl ? (
          <div className="group relative">
            <Avatar className="size-24 border-2 border-primary">
              <AvatarImage src={previewUrl} />
              <AvatarFallback><User className="size-12" /></AvatarFallback>
            </Avatar>
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <Button
                type="button"
                variant="ghost"
                className="text-white hover:text-white"
                onClick={() => {
                  setValue("profile_image", null);
                  setPreviewUrl(null);
                }}
              >
                Change
              </Button>
            </div>
          </div>
        ) : (
          <Field className="w-full">
            <FieldLabel>Portrait (optional)</FieldLabel>
            <FieldContent>
              <PortraitUpload
                disabled={isLoading}
                onSelect={(file) => setValue("profile_image", file)}
              />
            </FieldContent>
          </Field>
        )}
      </div>

      <Field>
        <FieldLabel>Given Name</FieldLabel>
        <FieldContent>
          <Input
            {...register("fname")}
            placeholder="Enter given name"
            disabled={isLoading}
            autoComplete="given-name"
          />
        </FieldContent>
        <FieldError errors={[errors.fname]} />
      </Field>

      <Field>
        <FieldLabel>Family Name</FieldLabel>
        <FieldContent>
          <Input
            {...register("lname")}
            placeholder="Enter family name"
            disabled={isLoading}
            autoComplete="family-name"
          />
        </FieldContent>
        <FieldError errors={[errors.lname]} />
      </Field>

      <Field>
        <FieldLabel>Program</FieldLabel>
        <FieldContent>
          <Controller
            name="course"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isLoading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a program" />
                </SelectTrigger>
                <SelectContent>
                  {programCatalog.map((program) => (
                    <SelectItem key={program.code} value={program.code}>
                      {program.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FieldContent>
        <FieldError errors={[errors.course]} />
      </Field>

      <Field>
        <FieldLabel>Level</FieldLabel>
        <FieldContent>
          <Input
            {...register("year", { valueAsNumber: true })}
            type="number"
            placeholder="Enter year level"
            disabled={isLoading}
            min={1}
            max={5}
          />
        </FieldContent>
        <FieldError errors={[errors.year]} />
      </Field>

      <div className={cn("mt-2 flex gap-2", onCancel ? "flex-col sm:flex-row" : "")}>
        <Button type="submit" disabled={isLoading} className="flex-1 text-white">
          {isLoading && <Loader2 className="animate-spin" />}
          {mode === "edit" ? "Save Changes" : "Register Student"}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={isLoading}
            onClick={onCancel}
            className="flex-1"
          >
            Cancel Edit
          </Button>
        )}
      </div>
    </form>
  );
}
