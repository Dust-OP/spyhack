import { Overview } from "@/components/overview";
import { PageTitle } from "@/components/shell/page-title";

export default function Home() {
  return (
    <>
      <PageTitle title="Overview">Which incidents need a person, and which responses are waiting for better evidence.</PageTitle>
      <Overview />
    </>
  );
}
