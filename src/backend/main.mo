import Array "mo:core/Array";
import List "mo:core/List";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import Order "mo:core/Order";

actor {
  // Type definition for conversation entry
  type ConversationEntry = {
    speaker : Text; // "traveler" or "local"
    originalText : Text;
    translatedText : Text;
    sourceLang : Text;
    targetLang : Text;
    timestamp : Int;
  };

  module ConversationEntry {
    public func compare(entry1 : ConversationEntry, entry2 : ConversationEntry) : Order.Order {
      if (entry1.timestamp < entry2.timestamp) { return #less };
      if (entry1.timestamp > entry2.timestamp) { return #greater };
      #equal;
    };
  };

  // Persistent state for entries using List
  let entries = List.empty<ConversationEntry>();

  // Add new conversation entry
  public shared ({ caller }) func addEntry(speaker : Text, originalText : Text, translatedText : Text, sourceLang : Text, targetLang : Text) : async () {
    if (speaker != "traveler" and speaker != "local") {
      Runtime.trap("Speaker must be 'traveler' or 'local'");
    };

    let entry : ConversationEntry = {
      speaker;
      originalText;
      translatedText;
      sourceLang;
      targetLang;
      timestamp = Time.now();
    };

    entries.add(entry);
  };

  // Get sorted conversation entries (limit to 50 most recent)
  public query ({ caller }) func getEntries() : async [ConversationEntry] {
    let entriesArray = entries.toArray().sort();
    let length = entriesArray.size();
    if (length > 50) {
      entriesArray.sliceToArray(length - 50, length);
    } else {
      entriesArray;
    };
  };

  // Clear all entries
  public shared ({ caller }) func clearEntries() : async () {
    entries.clear();
  };
};
