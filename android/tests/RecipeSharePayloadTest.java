package com.losprey.mealnest;

public final class RecipeSharePayloadTest {
    private static void same(String expected, CharSequence share) {
        String actual = RecipeSharePayload.firstLink(share, "losprey.github.io");
        if (!java.util.Objects.equals(actual, expected)) throw new AssertionError(actual);
    }

    public static void main(String[] args) {
        String recipe = "https://kuchynalidla.sk/recepty/chilli-con-carne";
        same(recipe, recipe);
        same(recipe, new StringBuilder("Chilli con carne\n" + recipe));
        same(recipe + "?a=1&b=2#recept", recipe + "?a=1&b=2#recept");
        same(recipe, "https://losprey.github.io/Revepattor/ " + recipe + ".");
        same(null, "intent://recipe content://shared/file file:///etc/passwd");
        same(null, "https://me:secret@example.com/recipe http://localhost/test");
        same(null, "<p>No URL</p>");
        same(null, "https://example.com/" + "a".repeat(4096));
        System.out.println("8 share payload checks passed");
    }
}
