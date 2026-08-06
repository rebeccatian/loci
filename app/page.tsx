import SignUpForm from "../components/custom/inputs/sign-up-form";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-2 m-12">
        <h2 className="font-heading text-2xl">Welcome to Loci</h2> 
        <h3>Create a digital map of memories.</h3>
      </div>
      <SignUpForm />
    </div>
  );
}
