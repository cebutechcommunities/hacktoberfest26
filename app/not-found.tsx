import Link from "next/link";
import { Header, Footer } from "@/components/site-chrome";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="edition">
        <div>
          <h1>That page isn’t here</h1>
          <p>
            Try <Link href="/">the front page</Link>, or see <Link href="/#made">the projects of every year</Link>.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
