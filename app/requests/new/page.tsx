import { RequestForm } from "@/components/request-form";
import { Card, PageIntro } from "@/components/visuals";
import { getDesk } from "@/lib/store";

export default function NewRequestPage() {
  const desk = getDesk();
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
        lede="The desk scores cost, the critical path, scope weight, and weekly load as soon as you submit. Nothing is sent onward."
      />
      <Card>
        <RequestForm projects={projects} people={people} />
      </Card>
    </div>
  );
}
