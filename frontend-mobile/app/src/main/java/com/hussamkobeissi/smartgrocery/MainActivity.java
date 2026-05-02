package com.hussamkobeissi.smartgrocery;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.InputMethodManager;
import android.content.Context;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final String API_BASE_URL = "http://10.0.2.2:4000/api";

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private LinearLayout root;
    private LinearLayout listContainer;
    private SharedPreferences prefs;

    private String token;
    private String householdId;
    private String householdName;
    private String inviteCode;
    private String listId;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("smart_grocery", MODE_PRIVATE);
        token = prefs.getString("token", null);
        householdId = prefs.getString("householdId", null);
        householdName = prefs.getString("householdName", null);
        inviteCode = prefs.getString("inviteCode", null);
        listId = prefs.getString("listId", null);

        if (token == null) {
            showAuth(false);
        } else if (listId == null) {
            showHousehold();
        } else {
            showList();
        }
    }

    private void baseScreen(String title) {
        ScrollView scroll = new ScrollView(this);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(20), dp(24), dp(20), dp(24));
        root.setBackgroundColor(Color.rgb(246, 248, 246));
        scroll.addView(root);
        setContentView(scroll);

        TextView heading = text(title, 28, Color.rgb(30, 65, 45), true);
        heading.setPadding(0, 0, 0, dp(16));
        root.addView(heading);
    }

    private void showAuth(boolean register) {
        baseScreen(register ? "Create account" : "Welcome back");
        EditText name = input("Name");
        if (register) root.addView(name);
        EditText email = input("Email");
        EditText password = input("Password");
        password.setInputType(0x00000081);
        root.addView(email);
        root.addView(password);

        Button primary = button(register ? "Register" : "Login");
        primary.setOnClickListener(v -> {
            hideKeyboard();
            JSONObject body = new JSONObject();
            try {
                if (register) body.put("name", name.getText().toString().trim());
                body.put("email", email.getText().toString().trim());
                body.put("password", password.getText().toString());
            } catch (Exception ignored) {
            }
            request(register ? "POST" : "POST", register ? "/auth/register" : "/auth/login", body,
                    data -> {
                        token = data.optString("token", null);
                        if (token == null || token.isEmpty()) throw new Exception("No token returned by backend");
                        prefs.edit().putString("token", token).apply();
                        showHousehold();
                    });
        });
        root.addView(primary);

        Button switchMode = flatButton(register ? "Already have an account? Login" : "Need an account? Register");
        switchMode.setOnClickListener(v -> showAuth(!register));
        root.addView(switchMode);
    }

    private void showHousehold() {
        baseScreen("Household");
        TextView help = text("Create a household or join one with an invite code.", 16, Color.DKGRAY, false);
        help.setPadding(0, 0, 0, dp(12));
        root.addView(help);

        EditText name = input("Household name");
        root.addView(name);
        Button create = button("Create household");
        create.setOnClickListener(v -> {
            JSONObject body = new JSONObject();
            try {
                body.put("name", name.getText().toString().trim());
            } catch (Exception ignored) {
            }
            request("POST", "/households", body, data -> saveHousehold(data, name.getText().toString().trim()));
        });
        root.addView(create);

        TextView or = text("or", 14, Color.GRAY, false);
        or.setGravity(Gravity.CENTER);
        or.setPadding(0, dp(10), 0, dp(4));
        root.addView(or);

        EditText code = input("Invite code");
        root.addView(code);
        Button join = button("Join household");
        join.setOnClickListener(v -> {
            JSONObject body = new JSONObject();
            try {
                body.put("inviteCode", code.getText().toString().trim());
            } catch (Exception ignored) {
            }
            request("POST", "/households/join", body, data -> saveHousehold(data, "Joined household"));
        });
        root.addView(join);

        Button logout = flatButton("Logout");
        logout.setOnClickListener(v -> clearSession());
        root.addView(logout);
    }

    private void saveHousehold(JSONObject data, String fallbackName) {
        householdId = data.optString("householdId", null);
        listId = data.optString("listId", null);
        inviteCode = data.optString("inviteCode", "");
        householdName = data.optString("name", fallbackName);
        if (householdId == null || listId == null) throw new RuntimeException("Backend did not return householdId/listId");
        prefs.edit()
                .putString("householdId", householdId)
                .putString("householdName", householdName)
                .putString("inviteCode", inviteCode)
                .putString("listId", listId)
                .apply();
        showList();
    }

    private void showList() {
        baseScreen(householdName == null ? "Grocery list" : householdName);
        if (inviteCode != null && !inviteCode.isEmpty()) {
            TextView code = text("Invite code: " + inviteCode, 14, Color.rgb(75, 95, 80), false);
            code.setPadding(0, 0, 0, dp(12));
            root.addView(code);
        }

        LinearLayout addRow = new LinearLayout(this);
        addRow.setOrientation(LinearLayout.HORIZONTAL);
        EditText itemName = input("Add item");
        addRow.addView(itemName, new LinearLayout.LayoutParams(0, dp(52), 1));
        Button add = button("+");
        add.setOnClickListener(v -> {
            String name = itemName.getText().toString().trim();
            if (name.isEmpty()) return;
            JSONObject body = new JSONObject();
            try {
                body.put("name", name);
                body.put("category", "Other");
                body.put("repeatInFutureLists", false);
            } catch (Exception ignored) {
            }
            request("POST", "/lists/" + listId + "/items", body, data -> {
                itemName.setText("");
                loadItems();
            });
        });
        addRow.addView(add, new LinearLayout.LayoutParams(dp(60), dp(52)));
        root.addView(addRow);

        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        Button refresh = flatButton("Refresh");
        refresh.setOnClickListener(v -> loadItems());
        Button switchHome = flatButton("Switch household");
        switchHome.setOnClickListener(v -> {
            prefs.edit().remove("householdId").remove("householdName").remove("inviteCode").remove("listId").apply();
            householdId = householdName = inviteCode = listId = null;
            showHousehold();
        });
        actions.addView(refresh, new LinearLayout.LayoutParams(0, dp(48), 1));
        actions.addView(switchHome, new LinearLayout.LayoutParams(0, dp(48), 1));
        root.addView(actions);

        listContainer = new LinearLayout(this);
        listContainer.setOrientation(LinearLayout.VERTICAL);
        root.addView(listContainer);
        loadItems();
    }

    private void loadItems() {
        request("GET", "/lists/" + listId + "/items", null, data -> {
            if (listContainer == null) return;
            listContainer.removeAllViews();

            List<JSONObject> needed = new ArrayList<>();
            List<JSONObject> picked = new ArrayList<>();
            JSONArray array = data.optJSONArray("_array");
            if (array == null) array = new JSONArray();
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.optJSONObject(i);
                if (item == null) continue;
                if ("needed".equals(item.optString("status"))) needed.add(item);
                else picked.add(item);
            }
            section("Need it", needed, listContainer);
            section("Have it", picked, listContainer);
        });
    }

    private void section(String title, List<JSONObject> items, LinearLayout parent) {
        TextView label = text(title, 20, Color.rgb(30, 65, 45), true);
        label.setPadding(0, dp(18), 0, dp(8));
        parent.addView(label);
        if (items.isEmpty()) {
            parent.addView(text("No items", 15, Color.GRAY, false));
            return;
        }
        for (JSONObject item : items) addItemRow(item, parent);
    }

    private void addItemRow(JSONObject item, LinearLayout parent) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(12), dp(10), dp(12), dp(10));
        card.setBackgroundColor(Color.WHITE);

        String name = item.optString("name", "Item");
        String detail = item.optString("category", "Other");
        String quantity = item.isNull("quantity") ? "" : item.optString("quantity", "");
        if (!quantity.isEmpty()) detail = detail + " - " + quantity;
        card.addView(text(name, 18, Color.rgb(30, 45, 35), true));
        card.addView(text(detail, 13, Color.GRAY, false));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        Button toggle = flatButton("needed".equals(item.optString("status")) ? "Mark have it" : "Need again");
        toggle.setOnClickListener(v -> {
            JSONObject body = new JSONObject();
            try {
                body.put("status", "needed".equals(item.optString("status")) ? "picked" : "needed");
            } catch (Exception ignored) {
            }
            request("PATCH", "/items/" + item.optString("itemId") + "/status", body, data -> loadItems());
        });
        Button delete = flatButton("Delete");
        delete.setTextColor(Color.rgb(160, 50, 45));
        delete.setOnClickListener(v -> new AlertDialog.Builder(this)
                .setTitle("Delete item")
                .setMessage("Delete " + name + "?")
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Delete", (dialog, which) ->
                        request("DELETE", "/items/" + item.optString("itemId"), null, data -> loadItems()))
                .show());
        row.addView(toggle, new LinearLayout.LayoutParams(0, dp(44), 1));
        row.addView(delete, new LinearLayout.LayoutParams(0, dp(44), 1));
        card.addView(row);

        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        params.setMargins(0, 0, 0, dp(10));
        parent.addView(card, params);
    }

    private interface Success {
        void run(JSONObject data) throws Exception;
    }

    private void request(String method, String path, JSONObject body, Success success) {
        ProgressBar spinner = new ProgressBar(this);
        root.addView(spinner);
        io.execute(() -> {
            try {
                HttpURLConnection conn = (HttpURLConnection) new URL(API_BASE_URL + path).openConnection();
                conn.setRequestMethod(method);
                conn.setRequestProperty("Accept", "application/json");
                if (token != null) conn.setRequestProperty("Authorization", "Bearer " + token);
                if (body != null) {
                    byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
                    conn.setDoOutput(true);
                    conn.setRequestProperty("Content-Type", "application/json");
                    conn.setRequestProperty("Content-Length", String.valueOf(bytes.length));
                    try (OutputStream os = conn.getOutputStream()) {
                        os.write(bytes);
                    }
                }
                int code = conn.getResponseCode();
                InputStream stream = code >= 200 && code < 300 ? conn.getInputStream() : conn.getErrorStream();
                String text = read(stream);
                if (code < 200 || code >= 300) throw new Exception(extractError(text, code));
                JSONObject envelope = text.isEmpty() ? new JSONObject() : new JSONObject(text);
                Object raw = envelope.opt("data");
                JSONObject data;
                if (raw instanceof JSONObject) data = (JSONObject) raw;
                else if (raw instanceof JSONArray) {
                    data = new JSONObject();
                    data.put("_array", raw);
                } else data = new JSONObject();
                main.post(() -> {
                    removeSpinner(spinner);
                    try {
                        success.run(data);
                    } catch (Exception e) {
                        toast(e.getMessage());
                    }
                });
            } catch (Exception e) {
                main.post(() -> {
                    removeSpinner(spinner);
                    toast(e.getMessage());
                });
            }
        });
    }

    private void removeSpinner(View spinner) {
        if (spinner.getParent() instanceof ViewGroup) {
            ((ViewGroup) spinner.getParent()).removeView(spinner);
        }
    }

    private String read(InputStream stream) throws Exception {
        if (stream == null) return "";
        BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8));
        StringBuilder out = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) out.append(line);
        return out.toString();
    }

    private String extractError(String text, int code) {
        try {
            JSONObject obj = new JSONObject(text);
            JSONObject error = obj.optJSONObject("error");
            if (error != null) return error.optString("message", "HTTP " + code);
            return obj.optString("message", "HTTP " + code);
        } catch (Exception ignored) {
            return "HTTP " + code;
        }
    }

    private EditText input(String hint) {
        EditText edit = new EditText(this);
        edit.setHint(hint);
        edit.setSingleLine(true);
        edit.setTextSize(16);
        edit.setPadding(dp(12), 0, dp(12), 0);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(52));
        params.setMargins(0, 0, 0, dp(10));
        edit.setLayoutParams(params);
        return edit;
    }

    private Button button(String text) {
        Button btn = new Button(this);
        btn.setText(text);
        btn.setTextSize(15);
        btn.setAllCaps(false);
        btn.setTextColor(Color.WHITE);
        btn.setBackgroundColor(Color.rgb(42, 105, 70));
        return btn;
    }

    private Button flatButton(String text) {
        Button btn = button(text);
        btn.setTextColor(Color.rgb(42, 105, 70));
        btn.setBackgroundColor(Color.TRANSPARENT);
        return btn;
    }

    private TextView text(String value, int sp, int color, boolean bold) {
        TextView tv = new TextView(this);
        tv.setText(value);
        tv.setTextSize(sp);
        tv.setTextColor(color);
        if (bold) tv.setTypeface(tv.getTypeface(), 1);
        return tv;
    }

    private void clearSession() {
        prefs.edit().clear().apply();
        token = householdId = householdName = inviteCode = listId = null;
        showAuth(false);
    }

    private void hideKeyboard() {
        View view = getCurrentFocus();
        if (view != null) {
            ((InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE))
                    .hideSoftInputFromWindow(view.getWindowToken(), 0);
        }
    }

    private void toast(String message) {
        Toast.makeText(this, message == null ? "Something went wrong" : message, Toast.LENGTH_LONG).show();
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }
}
