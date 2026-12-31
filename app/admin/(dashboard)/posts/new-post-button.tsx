import { Button } from "../../ui/elements";
import { newPost } from "./actions";

export default function NewPostButton() {
  return (
    <form action={newPost}>
      <Button type="submit" look="primary">
        New post
      </Button>
    </form>
  );
}
