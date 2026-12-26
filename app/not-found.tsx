import { Header, Footer } from "@/components/site-chrome";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="edition">
        <div>
          <h1>That page isn’t here</h1>
          <p>
            Try <a href="/">the front page</a>, or see <a href="/#made">the projects of every year</a>.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
