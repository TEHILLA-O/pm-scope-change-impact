import { RequestForm } from "@/components/request-form";
import { Card, PageIntro } from "@/components/visuals";
import { pageAccess } from "@/lib/access";
import { getDesk } from "@/lib/store";

export default async function NewRequestPage() {
  const desk = await getDesk();
  const access = await pageAccess();
  const projects = desk.projects().map((project) => ({
    id: project.id,
    name: project.name,
    tasks: project.tasks,
    team: project.team,
  }));
  const people = desk.people().map((person) => ({ id: person.id, name: person.name, role: person.role }));

  return (
    <div>
      <PageIntro
        kicker="New request"
        title="Describe the change"
        lede={
          access.canWrite
            ? "The desk scores cost, the critical path, scope weight, and weekly load as soon as you submit. Nothing is sent onward."
            : "This public demo previews the reading. Nothing is saved until you sign in."
        }
      />
      <Card>
        <RequestForm projects={projects} people={people} mode={access.canWrite ? "save" : "preview"} />
      </Card>
    </div>
  );
}
